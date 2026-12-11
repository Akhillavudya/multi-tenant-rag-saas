"""Billing: plan resolution, the Stripe webhook, and the checkout/portal routes.

The fifth security-critical file written before its implementation (Hard Rule
#4), and the one where a bug is most directly convertible into money. The
webhook is a **public, unauthenticated endpoint whose entire job is to change
what a customer is entitled to.** Every other write path in this system sits
behind a Clerk session; this one is reachable by anyone who can send a POST.

**Four properties are under test, and they fail in different directions.**

1. *Authenticity.* Only Stripe can change a plan. An unsigned or tampered
   payload must change nothing — the failure here is an attacker granting
   themselves Business tier by POSTing JSON.

2. *Idempotency.* Stripe guarantees at-least-once delivery and retries any
   non-2xx for three days. Applying the same event twice must be
   indistinguishable from applying it once.

3. *Ordering.* Events also arrive out of order, and the ledger does not help
   because reordered events have different ids. A stale `subscription.updated`
   replayed after a cancellation must not resurrect the paid plan. The defence
   is that the handler re-reads current state from the provider rather than
   trusting the event body — these tests are what stop someone "optimising"
   that round-trip away.

4. *Server-side authority.* The plan an org gets is derived from the price
   Stripe says was paid for. Nothing a client sends — not a plan name in a
   request body, not an org id in a webhook — may decide entitlement. This is
   the Phase 2/3 rule (`org_id` resolved server-side) arriving in a context
   where the reward for breaking it is a free subscription.

**What is deliberately NOT tested here:** that Stripe's own signature algorithm
is correct. `FakeBilling` verifies a simpler hash with the same *shape* — reject
unsigned, reject tampered, reject wrong-body — because the property under test
is that the endpoint refuses to act on an unverified payload, not that HMAC
works. The real algorithm is exercised by `stripe.Webhook.construct_event`,
which is Stripe's code and Stripe's tests.
"""

import uuid
from collections.abc import Iterator
from datetime import UTC, datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session, sessionmaker

from app.core.billing import (
    UnknownPriceError,
    entitled_plan,
    plan_for_price,
    price_for_plan,
)
from app.db.base import get_db
from app.db.tables import (
    Organization,
    PlanTier,
    Subscription,
    SubscriptionStatus,
    WebhookEvent,
)
from app.main import app
from app.providers.base import SubscriptionSnapshot
from app.providers.billing.fake import FakeBilling
from app.security.clerk import Principal, require_org, require_owner

CHECKOUT_URL = "/billing/checkout"
PORTAL_URL = "/billing/portal"
WEBHOOK_URL = "/billing/webhook"
SUBSCRIPTION_URL = "/billing/subscription"

PRICE_PRO = "price_pro_test"
PRICE_BUSINESS = "price_business_test"


# --------------------------------------------------------------------------
# Fixtures
# --------------------------------------------------------------------------


@pytest.fixture(autouse=True)
def price_config(monkeypatch: pytest.MonkeyPatch) -> None:
    """Point the price->plan map at known ids for every test in this file.

    autouse because every test needs it and forgetting it produces a confusing
    failure: the map is empty, every price is unknown, and every plan stays free
    for a reason that has nothing to do with what the test is checking.
    """
    from app.config import settings

    monkeypatch.setattr(settings, "stripe_price_pro", PRICE_PRO)
    monkeypatch.setattr(settings, "stripe_price_business", PRICE_BUSINESS)
    monkeypatch.setattr(settings, "frontend_base_url", "https://app.test")


@pytest.fixture
def provider() -> FakeBilling:
    return FakeBilling()


@pytest.fixture
def org(db: Session) -> Organization:
    organization = Organization(
        name="Acme", clerk_org_id=f"org_{uuid.uuid4().hex[:12]}", plan=PlanTier.FREE
    )
    db.add(organization)
    db.commit()
    return organization


@pytest.fixture
def billing_client(
    db_engine: Engine, provider: FakeBilling, org: Organization
) -> Iterator[TestClient]:
    """A client wired to the in-memory DB, the fake provider, and an owner.

    Auth is overridden rather than exercised — `test_bot_key.py` and the Clerk
    module own that. What matters here is that the *webhook* route is reachable
    WITHOUT these overrides mattering, which the unauthenticated tests below
    check by never sending a token.
    """
    from app.api.billing import get_billing_provider

    factory = sessionmaker(bind=db_engine, autoflush=False, expire_on_commit=False)

    def override_get_db() -> Iterator[Session]:
        session = factory()
        try:
            yield session
        finally:
            session.close()

    principal = Principal(
        org_id=org.id,
        clerk_org_id=org.clerk_org_id,
        clerk_user_id="user_test",
        role="owner",
    )

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_billing_provider] = lambda: provider
    app.dependency_overrides[require_org] = lambda: principal
    app.dependency_overrides[require_owner] = lambda: principal
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()


def post_event(
    client: TestClient,
    provider: FakeBilling,
    *,
    event_id: str,
    event_type: str,
    customer_id: str | None = None,
    subscription_id: str | None = None,
    client_reference_id: str | None = None,
):
    payload, signature = provider.signed_event(
        event_id=event_id,
        event_type=event_type,
        customer_id=customer_id,
        subscription_id=subscription_id,
        client_reference_id=client_reference_id,
    )
    return client.post(
        WEBHOOK_URL, content=payload, headers={"Stripe-Signature": signature}
    )


def reload_org(db: Session, org: Organization) -> Organization:
    db.expire_all()
    return db.get(Organization, org.id)


# --------------------------------------------------------------------------
# Pure plan resolution — no HTTP, no database
# --------------------------------------------------------------------------


def test_a_known_price_maps_to_its_plan() -> None:
    assert plan_for_price(PRICE_PRO) is PlanTier.PRO
    assert plan_for_price(PRICE_BUSINESS) is PlanTier.BUSINESS


def test_an_unknown_price_is_an_error_not_a_default() -> None:
    """A price we do not sell must never silently resolve to a plan.

    Returning FREE would be "safe", and would also mean a mistyped price id in
    .env downgrades every paying customer on their next webhook, with no error
    anywhere. Raising makes the misconfiguration loud at the one moment someone
    is watching.
    """
    with pytest.raises(UnknownPriceError):
        plan_for_price("price_something_else")


def test_the_price_map_round_trips() -> None:
    assert price_for_plan(PlanTier.PRO) == PRICE_PRO
    assert price_for_plan(PlanTier.BUSINESS) == PRICE_BUSINESS


def test_there_is_no_price_for_the_free_plan() -> None:
    """Free is the ABSENCE of a subscription, not a $0 one.

    Selling a zero-cost price would put Stripe in the path of every org that
    never pays: a customer object, a subscription, and a webhook for someone who
    has given us no payment details at all.
    """
    assert price_for_plan(PlanTier.FREE) is None


@pytest.mark.parametrize(
    "status",
    [
        SubscriptionStatus.ACTIVE,
        SubscriptionStatus.TRIALING,
        SubscriptionStatus.PAST_DUE,
    ],
)
def test_these_statuses_keep_the_paid_plan(status: SubscriptionStatus) -> None:
    """`past_due` is the interesting one: the charge failed but Stripe is still
    retrying, and cutting service off during the dunning window turns an expired
    card into a churn event."""
    snapshot = _snapshot(status=status)
    assert entitled_plan(snapshot) is PlanTier.PRO


@pytest.mark.parametrize(
    "status",
    [
        SubscriptionStatus.CANCELED,
        SubscriptionStatus.UNPAID,
        SubscriptionStatus.INCOMPLETE,
        SubscriptionStatus.INCOMPLETE_EXPIRED,
        SubscriptionStatus.PAUSED,
    ],
)
def test_these_statuses_fall_back_to_free(status: SubscriptionStatus) -> None:
    assert entitled_plan(_snapshot(status=status)) is PlanTier.FREE


def test_a_status_stripe_invents_later_falls_back_to_free() -> None:
    """The reason `subscriptions.status` is a VARCHAR and not a PG enum.

    An unrecognised status must degrade to free — wrong in the safe direction —
    rather than raising, because raising inside the webhook means a 500, three
    days of Stripe retries, and every billing change silently frozen.
    """
    assert entitled_plan(_snapshot(status="quantum_superposition")) is PlanTier.FREE


def test_an_unknown_price_on_an_active_subscription_still_raises() -> None:
    """Distinct from the status case on purpose. An unknown STATUS is Stripe
    evolving; an unknown PRICE is our configuration being wrong, and the two
    deserve opposite treatment."""
    with pytest.raises(UnknownPriceError):
        entitled_plan(_snapshot(price_id="price_mystery"))


def _snapshot(
    *,
    status: str = SubscriptionStatus.ACTIVE,
    price_id: str = PRICE_PRO,
    cancel_at_period_end: bool = False,
) -> SubscriptionSnapshot:
    return SubscriptionSnapshot(
        subscription_id="sub_1",
        customer_id="cus_1",
        price_id=price_id,
        status=str(status),
        current_period_end=datetime(2026, 9, 1, tzinfo=UTC),
        cancel_at_period_end=cancel_at_period_end,
    )


# --------------------------------------------------------------------------
# Webhook authenticity — the attacker's endpoint
# --------------------------------------------------------------------------


def test_an_unsigned_payload_changes_nothing(
    billing_client: TestClient, db: Session, org: Organization
) -> None:
    response = billing_client.post(WEBHOOK_URL, content=b'{"id":"evt_x"}')

    assert response.status_code == 400
    assert reload_org(db, org).plan is PlanTier.FREE


def test_a_forged_signature_changes_nothing(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    provider.make_snapshot(price_id=PRICE_BUSINESS)
    payload, _ = provider.signed_event(
        event_id="evt_forged",
        event_type="checkout.session.completed",
        customer_id="cus_test",
        subscription_id="sub_test",
        client_reference_id=str(org.id),
    )

    response = billing_client.post(
        WEBHOOK_URL, content=payload, headers={"Stripe-Signature": "t=1,v1=deadbeef"}
    )

    assert response.status_code == 400
    assert reload_org(db, org).plan is PlanTier.FREE


def test_a_tampered_body_changes_nothing(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    """Sign one payload, send another. This is the attack the signature exists
    to stop: a replayed-but-edited event upgrading a different org."""
    provider.make_snapshot(price_id=PRICE_BUSINESS)
    _, signature = provider.signed_event(
        event_id="evt_a",
        event_type="checkout.session.completed",
        customer_id="cus_test",
        subscription_id="sub_test",
        client_reference_id=str(uuid.uuid4()),
    )
    tampered, _ = provider.signed_event(
        event_id="evt_a",
        event_type="checkout.session.completed",
        customer_id="cus_test",
        subscription_id="sub_test",
        client_reference_id=str(org.id),
    )

    response = billing_client.post(
        WEBHOOK_URL, content=tampered, headers={"Stripe-Signature": signature}
    )

    assert response.status_code == 400
    assert reload_org(db, org).plan is PlanTier.FREE


def test_a_rejected_webhook_leaves_no_ledger_row(
    billing_client: TestClient, db: Session
) -> None:
    """An unverified event id must not be recorded as processed — otherwise an
    attacker who knows an event id can poison the ledger and make Stripe's
    genuine delivery of that event a no-op."""
    billing_client.post(
        WEBHOOK_URL,
        content=b'{"id":"evt_poison","type":"checkout.session.completed"}',
        headers={"Stripe-Signature": "nonsense"},
    )

    assert db.scalars(select(WebhookEvent)).all() == []


# --------------------------------------------------------------------------
# The upgrade path
# --------------------------------------------------------------------------


def test_checkout_completed_creates_the_subscription_and_raises_the_plan(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    provider.make_snapshot(
        subscription_id="sub_new", customer_id="cus_new", price_id=PRICE_PRO
    )

    response = post_event(
        billing_client,
        provider,
        event_id="evt_1",
        event_type="checkout.session.completed",
        customer_id="cus_new",
        subscription_id="sub_new",
        client_reference_id=str(org.id),
    )

    assert response.status_code == 200
    assert reload_org(db, org).plan is PlanTier.PRO

    subscription = db.scalars(select(Subscription)).one()
    assert subscription.org_id == org.id
    assert subscription.stripe_customer_id == "cus_new"
    assert subscription.stripe_subscription_id == "sub_new"
    assert subscription.plan is PlanTier.PRO
    assert subscription.status == SubscriptionStatus.ACTIVE


def test_the_caps_actually_rise(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    """PLAN §6's done-when, at the unit level: 'upgrade an org, watch caps rise'.

    Asserted through `Organization.limits` rather than by re-reading PLAN_LIMITS,
    because that property is what Phase 3 actually enforces on every message.
    """
    assert reload_org(db, org).limits["messages_per_month"] == 100

    provider.make_snapshot(
        subscription_id="sub_b", customer_id="cus_b", price_id=PRICE_BUSINESS
    )
    post_event(
        billing_client,
        provider,
        event_id="evt_up",
        event_type="checkout.session.completed",
        customer_id="cus_b",
        subscription_id="sub_b",
        client_reference_id=str(org.id),
    )

    upgraded = reload_org(db, org)
    assert upgraded.plan is PlanTier.BUSINESS
    assert upgraded.limits["messages_per_month"] == 10_000
    assert upgraded.limits["chatbots"] == 20


def test_the_event_body_cannot_choose_the_plan(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    """The plan comes from the PRICE the provider reports, never from anything
    in the request. Here the 'vendor' says pro; nothing an attacker writes in
    the payload can make it business."""
    provider.make_snapshot(
        subscription_id="sub_p", customer_id="cus_p", price_id=PRICE_PRO
    )

    post_event(
        billing_client,
        provider,
        event_id="evt_p",
        event_type="checkout.session.completed",
        customer_id="cus_p",
        subscription_id="sub_p",
        client_reference_id=str(org.id),
    )

    assert reload_org(db, org).plan is PlanTier.PRO


# --------------------------------------------------------------------------
# Idempotency
# --------------------------------------------------------------------------


def test_the_same_event_delivered_twice_is_applied_once(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    provider.make_snapshot(
        subscription_id="sub_i", customer_id="cus_i", price_id=PRICE_PRO
    )
    args = {
        "event_id": "evt_dup",
        "event_type": "checkout.session.completed",
        "customer_id": "cus_i",
        "subscription_id": "sub_i",
        "client_reference_id": str(org.id),
    }

    first = post_event(billing_client, provider, **args)
    second = post_event(billing_client, provider, **args)

    # Both 2xx: a duplicate is a success, not an error. Returning 4xx would make
    # Stripe retry the delivery it has already successfully made.
    assert first.status_code == 200
    assert second.status_code == 200
    assert second.json()["duplicate"] is True

    assert len(db.scalars(select(Subscription)).all()) == 1
    assert len(db.scalars(select(WebhookEvent)).all()) == 1


def test_a_duplicate_cannot_undo_a_later_change(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    """An old `checkout.session.completed` redelivered after a cancellation.

    Defence in depth, and worth being precise about which layer catches it:
    mutation-testing this file shows the failure appears when the
    `fetch_subscription` re-read is broken, NOT when the ledger is — because a
    re-applied duplicate reads current (cancelled) state anyway and lands on the
    same answer. The ledger's own teeth are in
    `test_the_same_event_delivered_twice_is_applied_once`, which counts rows.
    This test exists because both defences must hold for the *outcome* to be
    right, and the outcome is what a customer experiences.
    """
    provider.make_snapshot(
        subscription_id="sub_r", customer_id="cus_r", price_id=PRICE_PRO
    )
    upgrade = {
        "event_id": "evt_first",
        "event_type": "checkout.session.completed",
        "customer_id": "cus_r",
        "subscription_id": "sub_r",
        "client_reference_id": str(org.id),
    }
    post_event(billing_client, provider, **upgrade)

    provider.make_snapshot(
        subscription_id="sub_r",
        customer_id="cus_r",
        price_id=PRICE_PRO,
        status=SubscriptionStatus.CANCELED,
    )
    post_event(
        billing_client,
        provider,
        event_id="evt_cancel",
        event_type="customer.subscription.deleted",
        customer_id="cus_r",
        subscription_id="sub_r",
    )
    assert reload_org(db, org).plan is PlanTier.FREE

    post_event(billing_client, provider, **upgrade)  # redelivery

    assert reload_org(db, org).plan is PlanTier.FREE


# --------------------------------------------------------------------------
# Ordering
# --------------------------------------------------------------------------


def test_a_stale_event_follows_current_vendor_state_not_its_own_body(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    """Out-of-order delivery, which the ledger does NOT solve — these are
    different events with different ids.

    The subscription is cancelled at the vendor. A *new* `updated` event then
    arrives (Stripe genuinely does deliver these late). Because the handler
    re-reads the subscription instead of trusting the event, the cancellation
    stands. If someone later 'optimises' `fetch_subscription` away and reads the
    event body instead, this is the test that fails.
    """
    provider.make_snapshot(
        subscription_id="sub_o", customer_id="cus_o", price_id=PRICE_PRO
    )
    post_event(
        billing_client,
        provider,
        event_id="evt_o1",
        event_type="checkout.session.completed",
        customer_id="cus_o",
        subscription_id="sub_o",
        client_reference_id=str(org.id),
    )
    assert reload_org(db, org).plan is PlanTier.PRO

    # The vendor's truth moves on.
    provider.make_snapshot(
        subscription_id="sub_o",
        customer_id="cus_o",
        price_id=PRICE_PRO,
        status=SubscriptionStatus.CANCELED,
    )

    # A late 'updated' arrives, which in a naive implementation would carry the
    # old active payload and restore the plan.
    post_event(
        billing_client,
        provider,
        event_id="evt_o2",
        event_type="customer.subscription.updated",
        customer_id="cus_o",
        subscription_id="sub_o",
    )

    assert reload_org(db, org).plan is PlanTier.FREE


# --------------------------------------------------------------------------
# Cancellation and downgrade
# --------------------------------------------------------------------------


def test_deletion_downgrades_but_keeps_the_row(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    """The row survives so a returning customer reuses their Stripe customer
    instead of accumulating a second one with a split invoice history."""
    provider.make_snapshot(
        subscription_id="sub_d", customer_id="cus_d", price_id=PRICE_PRO
    )
    post_event(
        billing_client,
        provider,
        event_id="evt_d1",
        event_type="checkout.session.completed",
        customer_id="cus_d",
        subscription_id="sub_d",
        client_reference_id=str(org.id),
    )

    provider.make_snapshot(
        subscription_id="sub_d",
        customer_id="cus_d",
        price_id=PRICE_PRO,
        status=SubscriptionStatus.CANCELED,
    )
    post_event(
        billing_client,
        provider,
        event_id="evt_d2",
        event_type="customer.subscription.deleted",
        customer_id="cus_d",
        subscription_id="sub_d",
    )

    assert reload_org(db, org).plan is PlanTier.FREE
    subscription = db.scalars(select(Subscription)).one()
    assert subscription.status == SubscriptionStatus.CANCELED
    assert subscription.stripe_customer_id == "cus_d"


def test_a_pending_cancellation_keeps_the_plan_and_is_recorded(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    """Cancelling in Stripe's portal leaves the subscription ACTIVE with
    `cancel_at_period_end=true`. The customer paid through the period and keeps
    access; the dashboard needs the flag to say 'ending on the 30th' rather than
    a bare 'active' that looks like the cancellation failed."""
    provider.make_snapshot(
        subscription_id="sub_c", customer_id="cus_c", price_id=PRICE_PRO
    )
    post_event(
        billing_client,
        provider,
        event_id="evt_c1",
        event_type="checkout.session.completed",
        customer_id="cus_c",
        subscription_id="sub_c",
        client_reference_id=str(org.id),
    )

    provider.make_snapshot(
        subscription_id="sub_c",
        customer_id="cus_c",
        price_id=PRICE_PRO,
        status=SubscriptionStatus.ACTIVE,
        cancel_at_period_end=True,
    )
    post_event(
        billing_client,
        provider,
        event_id="evt_c2",
        event_type="customer.subscription.updated",
        customer_id="cus_c",
        subscription_id="sub_c",
    )

    assert reload_org(db, org).plan is PlanTier.PRO
    subscription = db.scalars(select(Subscription)).one()
    assert subscription.cancel_at_period_end is True


def test_past_due_does_not_cut_service_off(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    provider.make_snapshot(
        subscription_id="sub_pd", customer_id="cus_pd", price_id=PRICE_PRO
    )
    post_event(
        billing_client,
        provider,
        event_id="evt_pd1",
        event_type="checkout.session.completed",
        customer_id="cus_pd",
        subscription_id="sub_pd",
        client_reference_id=str(org.id),
    )

    provider.make_snapshot(
        subscription_id="sub_pd",
        customer_id="cus_pd",
        price_id=PRICE_PRO,
        status=SubscriptionStatus.PAST_DUE,
    )
    post_event(
        billing_client,
        provider,
        event_id="evt_pd2",
        event_type="customer.subscription.updated",
        customer_id="cus_pd",
        subscription_id="sub_pd",
    )

    assert reload_org(db, org).plan is PlanTier.PRO


# --------------------------------------------------------------------------
# Webhook robustness — events we cannot act on must still not retry forever
# --------------------------------------------------------------------------


def test_an_event_for_an_unknown_customer_is_accepted_and_ignored(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    """200, not 404. A 4xx makes Stripe retry for three days, and no amount of
    retrying will make a customer we have never seen resolve to one of our orgs
    — it is almost always an event from a different environment pointed at the
    same endpoint."""
    provider.make_snapshot(subscription_id="sub_ghost", customer_id="cus_ghost")

    response = post_event(
        billing_client,
        provider,
        event_id="evt_ghost",
        event_type="customer.subscription.updated",
        customer_id="cus_ghost",
        subscription_id="sub_ghost",
    )

    assert response.status_code == 200
    assert reload_org(db, org).plan is PlanTier.FREE


def test_an_event_type_we_do_not_handle_is_accepted_and_ignored(
    billing_client: TestClient, db: Session, provider: FakeBilling
) -> None:
    """Stripe sends dozens of event types and the dashboard makes it easy to
    subscribe to more by accident. Unhandled must mean 'ignored', not 'crash'."""
    response = post_event(
        billing_client,
        provider,
        event_id="evt_invoice",
        event_type="invoice.payment_succeeded",
        customer_id="cus_x",
    )

    assert response.status_code == 200


def test_an_unknown_price_does_not_downgrade_a_paying_customer(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    """Misconfiguration must fail loudly and change nothing, rather than
    quietly moving a paying customer to free."""
    provider.make_snapshot(
        subscription_id="sub_u", customer_id="cus_u", price_id=PRICE_PRO
    )
    post_event(
        billing_client,
        provider,
        event_id="evt_u1",
        event_type="checkout.session.completed",
        customer_id="cus_u",
        subscription_id="sub_u",
        client_reference_id=str(org.id),
    )

    provider.make_snapshot(
        subscription_id="sub_u", customer_id="cus_u", price_id="price_typo"
    )
    response = post_event(
        billing_client,
        provider,
        event_id="evt_u2",
        event_type="customer.subscription.updated",
        customer_id="cus_u",
        subscription_id="sub_u",
    )

    assert response.status_code == 500
    assert reload_org(db, org).plan is PlanTier.PRO


def test_the_webhook_needs_no_session_token(
    billing_client: TestClient, provider: FakeBilling, org: Organization, db: Session
) -> None:
    """Stripe cannot hold a Clerk session. The route must sit outside
    `require_org`, and its authentication must be the signature alone — which is
    precisely why the authenticity tests above matter so much."""
    provider.make_snapshot(
        subscription_id="sub_n", customer_id="cus_n", price_id=PRICE_PRO
    )
    payload, signature = provider.signed_event(
        event_id="evt_noauth",
        event_type="checkout.session.completed",
        customer_id="cus_n",
        subscription_id="sub_n",
        client_reference_id=str(org.id),
    )

    response = billing_client.post(
        WEBHOOK_URL, content=payload, headers={"Stripe-Signature": signature}
    )

    assert response.status_code == 200
    assert reload_org(db, org).plan is PlanTier.PRO


# --------------------------------------------------------------------------
# Checkout and portal routes
# --------------------------------------------------------------------------


def test_checkout_returns_a_url_and_carries_the_server_side_org_id(
    billing_client: TestClient, provider: FakeBilling, org: Organization
) -> None:
    """`client_reference_id` is the only link between a payment and a tenant on
    a first upgrade, and it must come from the authenticated principal — never
    from the request body. A client-supplied org id here would let anyone pay
    once and upgrade somebody else's org, or their own repeatedly."""
    response = billing_client.post(CHECKOUT_URL, json={"plan": "pro"})

    assert response.status_code == 200
    assert response.json()["url"].startswith("https://checkout.test/")

    call = provider.checkout_calls[-1]
    assert call["client_reference_id"] == str(org.id)
    assert call["price_id"] == PRICE_PRO


def test_checkout_refuses_the_free_plan(billing_client: TestClient) -> None:
    response = billing_client.post(CHECKOUT_URL, json={"plan": "free"})

    assert response.status_code == 422


def test_checkout_writes_nothing_until_stripe_says_so(
    billing_client: TestClient, db: Session, org: Organization
) -> None:
    """Starting checkout proves nothing — the browser can be closed on the
    payment page. Only the webhook writes."""
    billing_client.post(CHECKOUT_URL, json={"plan": "business"})

    assert db.scalars(select(Subscription)).all() == []
    assert reload_org(db, org).plan is PlanTier.FREE


def test_checkout_reuses_an_existing_stripe_customer(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    """A customer who cancelled and comes back must keep one Stripe identity,
    one saved card, and one invoice history."""
    db.add(
        Subscription(
            org_id=org.id,
            stripe_customer_id="cus_returning",
            stripe_subscription_id="sub_old",
            plan=PlanTier.PRO,
            status=SubscriptionStatus.CANCELED,
        )
    )
    db.commit()

    billing_client.post(CHECKOUT_URL, json={"plan": "pro"})

    assert provider.checkout_calls[-1]["customer_id"] == "cus_returning"


def test_the_portal_uses_the_orgs_own_customer_id(
    billing_client: TestClient, provider: FakeBilling, db: Session, org: Organization
) -> None:
    """The portal exposes invoices and payment methods. The customer id must be
    read from the authenticated org's row, never accepted from the caller —
    otherwise the endpoint is a lookup tool for anyone else's billing history."""
    db.add(
        Subscription(
            org_id=org.id,
            stripe_customer_id="cus_mine",
            stripe_subscription_id="sub_mine",
            plan=PlanTier.PRO,
            status=SubscriptionStatus.ACTIVE,
        )
    )
    db.commit()

    response = billing_client.post(PORTAL_URL, json={"customer_id": "cus_someone_else"})

    assert response.status_code == 200
    assert provider.portal_calls[-1]["customer_id"] == "cus_mine"


def test_the_portal_is_unavailable_before_the_first_payment(
    billing_client: TestClient,
) -> None:
    """A free org has no Stripe customer at all. 409 rather than 500, with a
    message the dashboard can render as 'upgrade first'."""
    response = billing_client.post(PORTAL_URL, json={})

    assert response.status_code == 409


def test_the_subscription_endpoint_reports_free_for_an_org_that_never_paid(
    billing_client: TestClient,
) -> None:
    response = billing_client.get(SUBSCRIPTION_URL)

    assert response.status_code == 200
    body = response.json()
    assert body["plan"] == "free"
    assert body["status"] is None
    assert body["limits"]["messages_per_month"] == 100


def test_the_subscription_endpoint_publishes_no_stripe_identifiers(
    billing_client: TestClient, db: Session, org: Organization
) -> None:
    """Same discipline as `/widget/config`: the response is a deliberate list.
    Stripe ids are not secrets, but they are also not the browser's business,
    and shipping them invites a frontend to start calling Stripe directly."""
    db.add(
        Subscription(
            org_id=org.id,
            stripe_customer_id="cus_secret",
            stripe_subscription_id="sub_secret",
            plan=PlanTier.PRO,
            status=SubscriptionStatus.ACTIVE,
        )
    )
    org.plan = PlanTier.PRO
    db.commit()

    body = billing_client.get(SUBSCRIPTION_URL).json()

    assert set(body) == {
        "plan",
        "status",
        "cancel_at_period_end",
        "current_period_end",
        "limits",
    }
    assert "cus_secret" not in response_text(body)
    assert "sub_secret" not in response_text(body)


def response_text(body: object) -> str:
    import json

    return json.dumps(body)
