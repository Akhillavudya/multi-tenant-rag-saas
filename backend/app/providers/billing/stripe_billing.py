"""Stripe, behind the `BillingProvider` contract.

**The only module in this codebase that imports `stripe`.** Hard Rule #2, and
the reason `core/billing.py` can be tested without a Stripe account.

Everything here is TEST MODE for Phase 6 — the secret key starts `sk_test_`, the
card is `4242 4242 4242 4242`, and no money moves. Going live is a key swap and
a new set of price ids, which is exactly why both are configuration.

**Three decisions worth naming.**

1. *A new `StripeClient` per instance, not the module-level `stripe.api_key`.*
   The global is process-wide mutable state: a test that sets it leaks into
   every later test, and two configurations cannot coexist. The client object
   scopes the credential to the provider instance.

2. *`fetch_subscription` re-reads from the API instead of trusting event bodies.*
   Webhook events are point-in-time snapshots delivered out of order. Reading
   current state costs one round-trip on a request nobody is waiting for, and
   removes an entire class of bug where a replayed `updated` undoes a later
   `deleted`.

3. *Errors are translated, never leaked.* Every `stripe.StripeError` becomes a
   `ProviderError` subclass, so `api/billing.py` maps the same small set of
   exceptions it already maps for the AI providers.

4. *Optional fields are read through `_field`, never `.get`.* In stripe <12 a
   `StripeObject` subclassed `dict`; from 12 onwards it does not, and `.get` is
   an `AttributeError` on every real webhook. `_field` reads whichever shape the
   SDK hands us, which is why the version pin is a range and not a hope.
"""

from __future__ import annotations

import logging
from collections.abc import Mapping
from datetime import UTC, datetime
from typing import Any

from app.providers.base import (
    BillingEvent,
    CheckoutSession,
    PortalSession,
    ProviderAuthError,
    ProviderInvalidRequestError,
    ProviderRateLimitError,
    ProviderSignatureError,
    ProviderTimeoutError,
    ProviderUnavailableError,
    SubscriptionSnapshot,
)

logger = logging.getLogger(__name__)

_PROVIDER = "stripe"


class StripeBilling:
    """BillingProvider backed by the Stripe API."""

    name = _PROVIDER

    def __init__(self, *, api_key: str, webhook_secret: str) -> None:
        import stripe

        self._stripe = stripe
        self._webhook_secret = webhook_secret
        # max_network_retries: Stripe's SDK retries idempotently on connection
        # errors and 5xx. Left at the SDK default of 2 rather than 0 because a
        # dropped connection while creating a Checkout session would otherwise
        # surface to a user as "upgrade failed" for no real reason.
        self._client = stripe.StripeClient(api_key)

    # -- BillingProvider ----------------------------------------------------

    def create_checkout_session(
        self,
        *,
        price_id: str,
        client_reference_id: str,
        success_url: str,
        cancel_url: str,
        customer_id: str | None = None,
        customer_email: str | None = None,
    ) -> CheckoutSession:
        params: dict[str, Any] = {
            "mode": "subscription",
            "line_items": [{"price": price_id, "quantity": 1}],
            "success_url": success_url,
            "cancel_url": cancel_url,
            # Our org id, round-tripped. This is the ONLY link between the
            # payment and the tenant on the very first upgrade, when no
            # stripe_customer_id exists on our side yet. Stripe echoes it back
            # on `checkout.session.completed`.
            "client_reference_id": client_reference_id,
            # Without this, a *subscription* created through Checkout does not
            # carry the session's metadata, and later `customer.subscription.*`
            # events arrive with no reference to our org at all. Belt and
            # braces alongside the customer-id lookup.
            "subscription_data": {"metadata": {"org_id": client_reference_id}},
        }
        if customer_id:
            # A returning customer keeps one identity, one saved card and one
            # invoice history. Passing customer and email together is an error
            # in Stripe's API — the customer already has one.
            params["customer"] = customer_id
        elif customer_email:
            params["customer_email"] = customer_email

        with self._translate():
            session = self._client.checkout.sessions.create(params=params)

        if not session.url:
            # Documented as optional in the API types; in practice always set
            # for a hosted session. Failing loudly beats redirecting to "None".
            raise ProviderUnavailableError(
                "Stripe returned a checkout session with no URL", provider=_PROVIDER
            )
        return CheckoutSession(id=session.id, url=session.url)

    def create_portal_session(
        self, *, customer_id: str, return_url: str
    ) -> PortalSession:
        with self._translate():
            session = self._client.billing_portal.sessions.create(
                params={"customer": customer_id, "return_url": return_url}
            )
        return PortalSession(url=session.url)

    def parse_event(self, *, payload: bytes, signature: str) -> BillingEvent:
        """Verify the signature, then reduce the event to identifiers.

        `construct_event` does three things at once, and all three matter: it
        recomputes the HMAC over the raw body, compares it in constant time, and
        rejects timestamps outside a 5-minute tolerance. The last one is what
        makes captured payloads non-replayable.
        """
        try:
            event = self._stripe.Webhook.construct_event(
                payload, signature, self._webhook_secret
            )
        except self._stripe.SignatureVerificationError as exc:
            # Deliberately not logging the payload: an unverified body is
            # attacker-controlled and does not belong in our logs.
            raise ProviderSignatureError(
                f"webhook signature verification failed: {exc}", provider=_PROVIDER
            ) from exc
        except ValueError as exc:
            raise ProviderInvalidRequestError(
                f"webhook payload is not valid JSON: {exc}", provider=_PROVIDER
            ) from exc

        # Past the signature check the body is authentic, but "authentic" is not
        # "the shape we expect" — a new API version can move a field. Anything
        # raised while reading becomes a ProviderInvalidRequestError, which
        # api/billing.py answers with a 400. That is deliberate: a retry of a
        # payload we cannot read will fail identically for three days.
        try:
            obj = event["data"]["object"]
            event_type = event["type"]

            # The two event families put the ids in different places, which is
            # the entire reason this normalisation exists rather than the
            # handler reaching into `data.object` itself.
            if event_type.startswith("checkout.session."):
                customer_id = _as_id(_field(obj, "customer"))
                subscription_id = _as_id(_field(obj, "subscription"))
                client_reference_id = _field(obj, "client_reference_id")
            else:
                # customer.subscription.* — the object IS the subscription.
                customer_id = _as_id(_field(obj, "customer"))
                subscription_id = _field(obj, "id")
                client_reference_id = _field(_field(obj, "metadata"), "org_id")

            return BillingEvent(
                id=event["id"],
                type=event_type,
                customer_id=customer_id,
                subscription_id=subscription_id,
                client_reference_id=client_reference_id,
            )
        except (AttributeError, KeyError, TypeError) as exc:
            raise ProviderInvalidRequestError(
                f"webhook payload has an unexpected shape: {exc!r}",
                provider=_PROVIDER,
            ) from exc

    def fetch_subscription(self, subscription_id: str) -> SubscriptionSnapshot:
        with self._translate():
            sub = self._client.subscriptions.retrieve(subscription_id)
        return _to_snapshot(sub)

    # -- error translation --------------------------------------------------

    def _translate(self):  # noqa: ANN202 - contextmanager factory
        """Map Stripe's exception hierarchy onto ours.

        `retryable` on the resulting error is what any future retry logic reads,
        so the classification is the point: a rate limit or an API outage is
        worth another attempt, a bad key or a bad price id never is.
        """
        from contextlib import contextmanager

        stripe = self._stripe

        @contextmanager
        def _cm():
            try:
                yield
            except stripe.AuthenticationError as exc:
                raise ProviderAuthError(str(exc), provider=_PROVIDER) from exc
            except stripe.RateLimitError as exc:
                raise ProviderRateLimitError(str(exc), provider=_PROVIDER) from exc
            except stripe.APIConnectionError as exc:
                # Covers timeouts too; the SDK does not separate them.
                raise ProviderTimeoutError(str(exc), provider=_PROVIDER) from exc
            except stripe.InvalidRequestError as exc:
                # A price id that does not exist, a customer already deleted.
                # Our bug or our config, never Stripe's — not retryable.
                raise ProviderInvalidRequestError(str(exc), provider=_PROVIDER) from exc
            except stripe.StripeError as exc:
                raise ProviderUnavailableError(str(exc), provider=_PROVIDER) from exc

        return _cm()


def _field(obj: Any, key: str, default: Any = None) -> Any:
    """Read an optional field off a Stripe object, a dict, or nothing.

    `StripeObject` stopped subclassing `dict` in stripe 12, so `.get` is an
    `AttributeError` and `obj[key]` is a `KeyError` on any absent field —
    neither is usable for a field that is legitimately allowed to be missing
    (`client_reference_id` is null for portal-initiated subscriptions, and
    `metadata` is absent until someone sets one).

    `getattr` with a default covers both SDK generations, since a StripeObject
    exposes its fields as attributes either way. The `Mapping` branch is for the
    plain dicts that appear when a payload is hand-built. An explicit JSON
    `null` collapses to `default` too: for every caller here, "absent" and
    "present but null" mean the same thing.
    """
    if obj is None:
        return default
    if isinstance(obj, Mapping):
        value = obj.get(key, default)
    else:
        value = getattr(obj, key, default)
    return default if value is None else value


def _as_id(value: Any) -> str | None:
    """Stripe fields are either an id string or an expanded object.

    Which one you get depends on the API version, the `expand` parameter, and
    occasionally the event type. Handling both is two lines; assuming one is a
    `TypeError` in a webhook at 3am.
    """
    if value is None:
        return None
    if isinstance(value, str):
        return value
    return _field(value, "id")


def _to_snapshot(sub: Any) -> SubscriptionSnapshot:
    """Reduce a Stripe subscription to the vendor-neutral snapshot."""
    items = sub["items"]["data"]
    if not items:
        raise ProviderInvalidRequestError(
            f"subscription {sub['id']} has no line items", provider=_PROVIDER
        )
    # One price per subscription — this product does not sell add-ons. If that
    # ever changes, this is the line that has to become a real decision rather
    # than an index.
    price_id = items[0]["price"]["id"]

    # Stripe moved current_period_end from the subscription onto the
    # subscription item in the 2025-03-31 API version. Reading both keeps this
    # working across the version pin changing under us.
    period_end = _field(sub, "current_period_end") or _field(
        items[0], "current_period_end"
    )

    return SubscriptionSnapshot(
        subscription_id=sub["id"],
        customer_id=_as_id(sub["customer"]) or "",
        price_id=price_id,
        status=sub["status"],
        # Unix seconds, and they are UTC. `utcfromtimestamp` would return a
        # NAIVE datetime that compares unequal to every aware one in the app.
        current_period_end=(
            datetime.fromtimestamp(period_end, tz=UTC) if period_end else None
        ),
        cancel_at_period_end=bool(_field(sub, "cancel_at_period_end")),
    )
