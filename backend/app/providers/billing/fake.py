"""In-memory BillingProvider. Test infrastructure, and only that.

This exists so the webhook tests Hard Rule #4 demands can be written FIRST and
run with no network, no Stripe account and no secret. Billing tests that need
live credentials are billing tests that get skipped, and the webhook is the one
endpoint in this system where an untested path hands out paid plans.

**It is never selected by configuration.** `settings.billing_provider` has no
`fake` option; the factory reaches it only via an explicit `get_billing("fake")`
call from a test. That is deliberate: a provider which grants subscriptions
without taking money must not be one typo in `.env` away from production.

**Signature verification is real in shape, fake in strength.** `parse_event`
requires the signature to equal `sha256(secret + payload)`, so a test that
forgets to sign, or signs a *different* body than it posts, fails exactly as it
would against Stripe. That is the property the tests need to assert on — that
the endpoint rejects unsigned and tampered payloads — and it does not require
reimplementing Stripe's timestamped HMAC scheme.
"""

from __future__ import annotations

import hashlib
import json
from datetime import UTC, datetime

from app.providers.base import (
    BillingEvent,
    CheckoutSession,
    PortalSession,
    ProviderInvalidRequestError,
    ProviderSignatureError,
    SubscriptionSnapshot,
)

_PROVIDER = "fake"


def fake_signature(payload: bytes, secret: str) -> str:
    """The signature `FakeBilling.parse_event` will accept for this body.

    Exported so tests can sign a payload the same way the provider checks it,
    without duplicating the rule. A test that hand-rolls the hash is a test that
    keeps passing after the rule changes.
    """
    return hashlib.sha256(secret.encode() + payload).hexdigest()


class FakeBilling:
    """A BillingProvider backed by dicts.

    Subscriptions are stored by id and can be mutated directly by a test
    (`provider.set_subscription(...)`), which is what makes the out-of-order
    delivery tests possible: post a stale event, having already moved the
    "vendor's" state on, and assert the handler follows the vendor rather than
    the event body.
    """

    name = _PROVIDER

    def __init__(self, *, webhook_secret: str = "whsec_test") -> None:
        self._webhook_secret = webhook_secret
        self._subscriptions: dict[str, SubscriptionSnapshot] = {}
        # Every checkout/portal call is recorded so tests can assert on what was
        # sent — particularly that `client_reference_id` carries the org id,
        # which is the only link between a payment and a tenant.
        self.checkout_calls: list[dict[str, object]] = []
        self.portal_calls: list[dict[str, object]] = []

    # -- test helpers -------------------------------------------------------

    def set_subscription(self, snapshot: SubscriptionSnapshot) -> None:
        """Set what the 'vendor' currently believes about a subscription."""
        self._subscriptions[snapshot.subscription_id] = snapshot

    def make_snapshot(
        self,
        *,
        subscription_id: str = "sub_test",
        customer_id: str = "cus_test",
        price_id: str = "price_pro",
        status: str = "active",
        current_period_end: datetime | None = None,
        cancel_at_period_end: bool = False,
    ) -> SubscriptionSnapshot:
        snapshot = SubscriptionSnapshot(
            subscription_id=subscription_id,
            customer_id=customer_id,
            price_id=price_id,
            status=status,
            current_period_end=current_period_end or datetime(2026, 9, 1, tzinfo=UTC),
            cancel_at_period_end=cancel_at_period_end,
        )
        self.set_subscription(snapshot)
        return snapshot

    def signed_event(
        self,
        *,
        event_id: str,
        event_type: str,
        customer_id: str | None = None,
        subscription_id: str | None = None,
        client_reference_id: str | None = None,
    ) -> tuple[bytes, str]:
        """Build a (payload, signature) pair the endpoint will accept."""
        payload = json.dumps(
            {
                "id": event_id,
                "type": event_type,
                "customer": customer_id,
                "subscription": subscription_id,
                "client_reference_id": client_reference_id,
            }
        ).encode()
        return payload, fake_signature(payload, self._webhook_secret)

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
        self.checkout_calls.append(
            {
                "price_id": price_id,
                "client_reference_id": client_reference_id,
                "success_url": success_url,
                "cancel_url": cancel_url,
                "customer_id": customer_id,
                "customer_email": customer_email,
            }
        )
        n = len(self.checkout_calls)
        return CheckoutSession(
            id=f"cs_test_{n}", url=f"https://checkout.test/session/{n}"
        )

    def create_portal_session(
        self, *, customer_id: str, return_url: str
    ) -> PortalSession:
        self.portal_calls.append({"customer_id": customer_id, "return_url": return_url})
        return PortalSession(url=f"https://portal.test/{customer_id}")

    def parse_event(self, *, payload: bytes, signature: str) -> BillingEvent:
        expected = fake_signature(payload, self._webhook_secret)
        # Constant-time comparison is the habit worth keeping even in a fake:
        # the real provider's verification is timing-sensitive, and a fake that
        # models the shape but not the discipline teaches the wrong reflex.
        if not _constant_time_equals(signature, expected):
            raise ProviderSignatureError("bad signature", provider=_PROVIDER)

        try:
            body = json.loads(payload)
        except json.JSONDecodeError as exc:
            raise ProviderInvalidRequestError(
                f"payload is not JSON: {exc}", provider=_PROVIDER
            ) from exc

        return BillingEvent(
            id=body["id"],
            type=body["type"],
            customer_id=body.get("customer"),
            subscription_id=body.get("subscription"),
            client_reference_id=body.get("client_reference_id"),
        )

    def fetch_subscription(self, subscription_id: str) -> SubscriptionSnapshot:
        snapshot = self._subscriptions.get(subscription_id)
        if snapshot is None:
            raise ProviderInvalidRequestError(
                f"no such subscription {subscription_id!r}", provider=_PROVIDER
            )
        return snapshot


def _constant_time_equals(a: str, b: str) -> bool:
    import hmac

    return hmac.compare_digest(a, b)
