"""`StripeBilling` against the real Stripe SDK — the seam `test_billing.py` fakes.

`test_billing.py` proves the *handler* is correct by driving it through
`FakeBilling`. That is the right seam for entitlement logic, but it means the
one module that actually touches the vendor — `providers/billing/stripe_billing`
— had zero coverage, and a bug there is invisible until a real webhook arrives.

That is not hypothetical. It shipped: `StripeObject` subclassed `dict` up to
stripe 11 and stopped in 12, so `obj.get("customer")` raised `AttributeError` on
**every** webhook. The whole suite was green because no test ever reached this
file. These tests exist to make that class of bug — vendor API-surface drift —
fail here instead of in production.

**No network, no Stripe account, no secret.** Two SDK entry points work entirely
offline: `stripe.Webhook.construct_event` (pure HMAC over bytes we sign
ourselves) and `Subscription.construct_from` (deserialisation only). Everything
else — creating a session, retrieving a subscription — is an HTTP call and is
deliberately out of scope; those are Stripe's to get right.

**What is under test is shape-reading, not business logic.** Does the provider
find the ids where a genuine payload puts them, survive fields that are
legitimately absent, and translate a bad signature into our exception type.
"""

import hashlib
import hmac
import json
import time
from typing import Any

import pytest
import stripe

from app.providers.base import (
    BillingProvider,
    ProviderInvalidRequestError,
    ProviderSignatureError,
)
from app.providers.billing.stripe_billing import StripeBilling, _to_snapshot

WEBHOOK_SECRET = "whsec_test_only_never_real"


@pytest.fixture
def provider() -> StripeBilling:
    """A provider with credentials that are syntactically valid and useless.

    Constructing a `StripeClient` does not contact Stripe, so a fake key is
    enough for every offline path. If a test ever starts failing with an auth
    error, that test has grown a network call and should be deleted or mocked.
    """
    return StripeBilling(
        api_key="sk_test_not_a_real_key", webhook_secret=WEBHOOK_SECRET
    )


def sign(payload: dict[str, Any], *, secret: str = WEBHOOK_SECRET) -> tuple[bytes, str]:
    """Build a genuinely Stripe-signed payload.

    Reproduces the real scheme: HMAC-SHA256 over `f"{timestamp}.{raw_body}"`,
    formatted as `t=<ts>,v1=<hex>`. The body is serialised **once** and the
    exact bytes are both signed and returned — re-serialising would produce a
    different byte string and a signature that cannot verify, which is the
    single most common way to break a webhook by hand.
    """
    body = json.dumps(payload).encode()
    timestamp = int(time.time())
    digest = hmac.new(
        secret.encode(), f"{timestamp}.".encode() + body, hashlib.sha256
    ).hexdigest()
    return body, f"t={timestamp},v1={digest}"


def event(event_type: str, obj: dict[str, Any], *, event_id: str = "evt_1") -> dict:
    """The envelope every real Stripe event carries.

    `"object": "event"` is not decoration — stripe 15's `construct_event` reads
    it to decide whether the payload is a v1 or a v2 event. A hand-built payload
    that omits it fails in a way that looks like a bug in our code and is not.
    """
    return {
        "id": event_id,
        "object": "event",
        "type": event_type,
        "data": {"object": obj},
    }


# --------------------------------------------------------------------------
# Contract
# --------------------------------------------------------------------------


def test_stripe_billing_satisfies_the_provider_protocol(
    provider: StripeBilling,
) -> None:
    """The factory's return type is a promise; this is the only thing checking it.

    `BillingProvider` is a runtime_checkable Protocol, so this catches a
    renamed or dropped method — the failure mode where `get_billing()` returns
    something the handler cannot call.
    """
    assert isinstance(provider, BillingProvider)


# --------------------------------------------------------------------------
# parse_event — the path that was broken
# --------------------------------------------------------------------------


def test_checkout_session_completed_yields_the_ids_the_handler_needs(
    provider: StripeBilling,
) -> None:
    """The upgrade path. This is the exact call that raised AttributeError."""
    payload, signature = sign(
        event(
            "checkout.session.completed",
            {
                "id": "cs_1",
                "object": "checkout.session",
                "customer": "cus_1",
                "subscription": "sub_1",
                "client_reference_id": "11111111-1111-1111-1111-111111111111",
            },
        )
    )

    parsed = provider.parse_event(payload=payload, signature=signature)

    assert parsed.id == "evt_1"
    assert parsed.type == "checkout.session.completed"
    assert parsed.customer_id == "cus_1"
    assert parsed.subscription_id == "sub_1"
    assert parsed.client_reference_id == "11111111-1111-1111-1111-111111111111"


def test_subscription_event_reads_the_org_id_out_of_metadata(
    provider: StripeBilling,
) -> None:
    """The other event family: the object IS the subscription, ids move.

    `client_reference_id` does not exist on a subscription — the org id lives in
    `metadata.org_id`. Getting this branch wrong means renewals and cancellations
    silently fail to resolve an org while checkout keeps working.
    """
    payload, signature = sign(
        event(
            "customer.subscription.updated",
            {
                "id": "sub_1",
                "object": "subscription",
                "customer": "cus_1",
                "metadata": {"org_id": "22222222-2222-2222-2222-222222222222"},
            },
        )
    )

    parsed = provider.parse_event(payload=payload, signature=signature)

    assert parsed.subscription_id == "sub_1"
    assert parsed.customer_id == "cus_1"
    assert parsed.client_reference_id == "22222222-2222-2222-2222-222222222222"


def test_an_expanded_customer_object_resolves_to_its_id(
    provider: StripeBilling,
) -> None:
    """Stripe sends `customer` as an id string OR a full object.

    Which one depends on the API version and the event, and it can change
    without us doing anything. `_as_id` handles both; without it the customer
    lookup compares an id against a dict and silently finds no org.
    """
    payload, signature = sign(
        event(
            "customer.subscription.deleted",
            {
                "id": "sub_1",
                "object": "subscription",
                "customer": {"id": "cus_1", "object": "customer"},
                "metadata": {},
            },
        )
    )

    parsed = provider.parse_event(payload=payload, signature=signature)

    assert parsed.customer_id == "cus_1"


@pytest.mark.parametrize(
    ("description", "obj"),
    [
        ("no metadata key at all", {"id": "sub_1", "object": "subscription"}),
        (
            "metadata present but empty",
            {"id": "sub_1", "object": "subscription", "metadata": {}},
        ),
        (
            "metadata without org_id",
            {"id": "sub_1", "object": "subscription", "metadata": {"other": "x"}},
        ),
        (
            "customer explicitly null",
            {"id": "sub_1", "object": "subscription", "customer": None},
        ),
    ],
)
def test_absent_optional_fields_parse_to_none_rather_than_raising(
    provider: StripeBilling, description: str, obj: dict[str, Any]
) -> None:
    """Optional means optional — absent, empty, and null must all be survivable.

    Every one of these shapes occurs in real traffic: a subscription created in
    the Stripe dashboard has no metadata, and a deleted customer comes back
    null. Raising here would turn a routine event into a 500 and a three-day
    retry loop. `handle_event` already treats an unresolvable org as a 200
    "unknown" — it only gets the chance if parsing does not blow up first.
    """
    payload, signature = sign(event("customer.subscription.updated", obj))

    parsed = provider.parse_event(payload=payload, signature=signature)

    assert parsed.client_reference_id is None, description
    assert parsed.subscription_id == "sub_1"


def test_a_payload_missing_data_object_is_a_typed_error_not_a_crash(
    provider: StripeBilling,
) -> None:
    """Signed but structurally wrong → ProviderInvalidRequestError, i.e. a 400.

    A future API version could move a field we index into. Letting the raw
    KeyError escape means it misses `api/billing.py`'s `except ProviderError`
    and becomes a 500 — which tells Stripe to retry a payload that will fail
    identically every time for three days.
    """
    payload, signature = sign(
        {"id": "evt_1", "object": "event", "type": "customer.subscription.updated"}
    )

    with pytest.raises(ProviderInvalidRequestError):
        provider.parse_event(payload=payload, signature=signature)


# --------------------------------------------------------------------------
# Signature verification — real HMAC, not the fake's stand-in
# --------------------------------------------------------------------------


def test_a_signature_from_the_wrong_secret_is_rejected(
    provider: StripeBilling,
) -> None:
    """The whole security model in one assertion.

    Someone who knows the endpoint URL but not the signing secret must not be
    able to grant themselves a plan. Note this is a *correctly formatted*
    signature — the rejection comes from the HMAC comparison, not from parsing.
    """
    payload, signature = sign(
        event("checkout.session.completed", {"customer": "cus_1"}),
        secret="whsec_attacker_guess",
    )

    with pytest.raises(ProviderSignatureError):
        provider.parse_event(payload=payload, signature=signature)


def test_a_tampered_body_invalidates_a_real_signature(
    provider: StripeBilling,
) -> None:
    """Signature covers the body, so editing one byte breaks it.

    This is why the endpoint reads `await request.body()` and never a parsed
    model: re-serialising the JSON changes the bytes and the signature would
    fail even for a genuine Stripe request.
    """
    payload, signature = sign(
        event("checkout.session.completed", {"customer": "cus_1"})
    )
    tampered = payload.replace(b"cus_1", b"cus_2")

    with pytest.raises(ProviderSignatureError):
        provider.parse_event(payload=tampered, signature=signature)


def test_a_stale_timestamp_is_rejected_even_with_a_valid_hmac(
    provider: StripeBilling,
) -> None:
    """Replay protection. A captured payload has a shelf life of ~5 minutes.

    The signature stays mathematically valid forever, so without the timestamp
    tolerance anyone who ever saw one genuine request could replay it. This is
    the property that would be lost by hand-rolling the HMAC check.
    """
    body = json.dumps(
        event("checkout.session.completed", {"customer": "cus_1"})
    ).encode()
    old = int(time.time()) - 3600
    digest = hmac.new(
        WEBHOOK_SECRET.encode(), f"{old}.".encode() + body, hashlib.sha256
    ).hexdigest()

    with pytest.raises(ProviderSignatureError):
        provider.parse_event(payload=body, signature=f"t={old},v1={digest}")


def test_a_malformed_signature_header_does_not_escape_as_its_own_exception(
    provider: StripeBilling,
) -> None:
    """Junk in the header is a rejection, not an unhandled error type."""
    payload, _ = sign(event("checkout.session.completed", {"customer": "cus_1"}))

    with pytest.raises(ProviderSignatureError):
        provider.parse_event(payload=payload, signature="not-a-signature")


def test_a_non_json_body_is_a_typed_error(provider: StripeBilling) -> None:
    """Signed garbage still must not raise a bare ValueError."""
    body = b"this is not json"
    timestamp = int(time.time())
    digest = hmac.new(
        WEBHOOK_SECRET.encode(), f"{timestamp}.".encode() + body, hashlib.sha256
    ).hexdigest()

    with pytest.raises(ProviderInvalidRequestError):
        provider.parse_event(payload=body, signature=f"t={timestamp},v1={digest}")


# --------------------------------------------------------------------------
# _to_snapshot — the other side, reached only by fetch_subscription
# --------------------------------------------------------------------------


def subscription(**overrides: Any) -> stripe.Subscription:
    """A deserialised Stripe subscription, built the way the SDK builds one.

    `construct_from` is the SDK's own deserialiser, so this produces the real
    `StripeObject` — the type whose missing `.get` caused the bug. A plain dict
    here would test nothing, because dicts have `.get`.
    """
    data: dict[str, Any] = {
        "id": "sub_1",
        "object": "subscription",
        "customer": "cus_1",
        "status": "active",
        "current_period_end": 1_800_000_000,
        "items": {
            "object": "list",
            "data": [
                {
                    "id": "si_1",
                    "object": "subscription_item",
                    "price": {"id": "price_pro"},
                }
            ],
        },
    }
    data.update(overrides)
    return stripe.Subscription.construct_from(data, "sk_test_not_a_real_key")


def test_a_subscription_reduces_to_the_vendor_neutral_snapshot() -> None:
    """The happy path, including the Unix-seconds → aware-datetime conversion."""
    snapshot = _to_snapshot(subscription())

    assert snapshot.subscription_id == "sub_1"
    assert snapshot.customer_id == "cus_1"
    assert snapshot.price_id == "price_pro"
    assert snapshot.status == "active"
    assert snapshot.cancel_at_period_end is False
    assert snapshot.current_period_end is not None
    assert (
        snapshot.current_period_end.tzinfo is not None
    ), "naive datetimes compare wrong"
    assert snapshot.current_period_end.timestamp() == 1_800_000_000


def test_period_end_is_read_off_the_item_when_the_subscription_lacks_it() -> None:
    """Stripe's 2025-03-31 API version moved this field onto the item.

    Reading only the subscription would leave `current_period_end` null for
    anyone on the newer version — the renewal date silently disappears from the
    billing page and nothing errors.
    """
    sub = subscription(
        current_period_end=None,
        items={
            "object": "list",
            "data": [
                {
                    "id": "si_1",
                    "object": "subscription_item",
                    "price": {"id": "price_pro"},
                    "current_period_end": 1_900_000_000,
                }
            ],
        },
    )

    snapshot = _to_snapshot(sub)

    assert snapshot.current_period_end is not None
    assert snapshot.current_period_end.timestamp() == 1_900_000_000


def test_a_pending_cancellation_carries_its_flag_through() -> None:
    """`cancel_at_period_end` is what distinguishes "cancelling" from "cancelled".

    The org keeps its plan until the period ends, so this flag is the only thing
    that lets the UI say so. Dropping it would show a paid user nothing until
    their access vanished without warning.
    """
    snapshot = _to_snapshot(subscription(cancel_at_period_end=True))

    assert snapshot.cancel_at_period_end is True


def test_a_subscription_with_no_line_items_is_rejected_loudly() -> None:
    """No item means no price means no plan — guessing here would grant one."""
    sub = subscription(items={"object": "list", "data": []})

    with pytest.raises(ProviderInvalidRequestError):
        _to_snapshot(sub)


def test_an_expanded_customer_on_a_subscription_reduces_to_its_id() -> None:
    """Same id-or-object ambiguity as in events, on the fetch path this time."""
    snapshot = _to_snapshot(
        subscription(customer={"id": "cus_9", "object": "customer"})
    )

    assert snapshot.customer_id == "cus_9"
