"""Billing logic: prices to plans, events to plan changes.

The layer between a vendor-neutral `SubscriptionSnapshot` and the one column
Phase 3 enforces, `organizations.plan`. No Stripe import appears here — that is
`providers/billing/stripe_billing.py`'s job — and no HTTP appears here either,
which is what lets most of this file be tested as plain functions.

**The rule the whole module is built around: entitlement is derived from what
the vendor says was PAID FOR, never from anything a caller sends.** A plan name
in a request body, an org id in a webhook payload, a price in an event — none of
those decide anything. The price id comes back from `fetch_subscription`, and
the plan comes from the price.

**Two failures, treated deliberately differently.**

- An unrecognised *status* degrades to FREE. Stripe owns that vocabulary and can
  extend it; raising would 500 the webhook and freeze billing for the three days
  Stripe spends retrying.
- An unrecognised *price* raises. That is our configuration being wrong, and the
  quiet alternative — treating it as free — would downgrade every paying
  customer on their next webhook with no error anywhere.

The tell for which treatment a failure deserves: *whose mistake is it, and does
continuing make it worse?* Stripe adding a status is not our mistake and
continuing is harmless. A mistyped price id is our mistake and continuing
silently destroys revenue.
"""

from __future__ import annotations

import logging
import uuid
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import settings
from app.db.tables import (
    ACTIVE_SUBSCRIPTION_STATUSES,
    Organization,
    PlanTier,
    Subscription,
    WebhookEvent,
)
from app.providers.base import BillingProvider, SubscriptionSnapshot

logger = logging.getLogger(__name__)


class UnknownPriceError(Exception):
    """A price id with no plan behind it.

    Its own type rather than `ValueError` so `api/billing.py` can map it to a
    500 that names the misconfiguration, and so a test can assert on it without
    also matching every other bad-value error in the call stack.
    """


# Event types that change entitlement. Everything else Stripe sends —
# invoices, payment intents, charges — is acknowledged and dropped. Handling an
# event you do not need is how a webhook grows logic nobody can explain.
HANDLED_EVENT_TYPES: frozenset[str] = frozenset(
    {
        "checkout.session.completed",
        "customer.subscription.created",
        "customer.subscription.updated",
        "customer.subscription.deleted",
    }
)


# --------------------------------------------------------------------------
# Prices and plans
# --------------------------------------------------------------------------


def _price_map() -> dict[str, PlanTier]:
    """Built per call rather than at import.

    A module-level dict would freeze whatever `.env` said at import time, which
    breaks every test that overrides a price id and would make a config reload
    a restart. Two dictionary literals per webhook is not a cost worth
    optimising against that.
    """
    mapping: dict[str, PlanTier] = {}
    if settings.stripe_price_pro:
        mapping[settings.stripe_price_pro] = PlanTier.PRO
    if settings.stripe_price_business:
        mapping[settings.stripe_price_business] = PlanTier.BUSINESS
    return mapping


def plan_for_price(price_id: str) -> PlanTier:
    """Which plan a Stripe price grants. Raises on anything unrecognised."""
    plan = _price_map().get(price_id)
    if plan is None:
        raise UnknownPriceError(
            f"price {price_id!r} maps to no plan; "
            "check STRIPE_PRICE_PRO / STRIPE_PRICE_BUSINESS"
        )
    return plan


def price_for_plan(plan: PlanTier) -> str | None:
    """The price to charge for a plan, or None for FREE.

    FREE has no price on purpose: free is the *absence* of a subscription, not a
    $0 one. Selling a zero-cost price would create a Stripe customer, a
    subscription and a webhook stream for every org that never intends to pay.
    """
    for price_id, mapped in _price_map().items():
        if mapped is plan:
            return price_id
    return None


def entitled_plan(snapshot: SubscriptionSnapshot) -> PlanTier:
    """The plan this subscription currently entitles its org to.

    Status is checked BEFORE price, and the order is load-bearing: a cancelled
    subscription is worth FREE regardless of what it used to pay for, so a price
    id that has since been retired in Stripe must not raise while downgrading
    someone. Only a subscription that is actually live needs its price resolved.
    """
    if snapshot.status not in ACTIVE_SUBSCRIPTION_STATUSES:
        return PlanTier.FREE
    return plan_for_price(snapshot.price_id)


# --------------------------------------------------------------------------
# Applying an event
# --------------------------------------------------------------------------


def claim_event(db: Session, *, event_id: str, event_type: str) -> bool:
    """Record an event as processed. False if it was already.

    The INSERT is the claim, and it must be the FIRST write of the transaction
    that applies the effect. The unique primary key is what makes a concurrent
    duplicate lose — a `SELECT` to check first would leave a gap, and duplicate
    webhook deliveries land in that gap by construction, because a retry is
    triggered by the original being slow and therefore overlaps it.

    `flush`, not `commit`: the claim and the plan change must land or fail
    together. Committing here would leave an event marked processed whose effect
    then failed to apply — and Stripe's retry would be refused as a duplicate.
    """
    db.add(WebhookEvent(id=event_id, event_type=event_type))
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        logger.info(
            "duplicate webhook event ignored",
            extra={"event_id": event_id, "event_type": event_type},
        )
        return False
    return True


def resolve_org(
    db: Session,
    *,
    customer_id: str | None,
    client_reference_id: str | None,
) -> Organization | None:
    """Find the org an event concerns, or None.

    Two routes, tried in order, because the first event of an org's life has no
    local Stripe identity to look up yet:

    1. `stripe_customer_id` on an existing subscription row — the normal path
       for every event after the first.
    2. `client_reference_id`, our own org id round-tripped through Checkout —
       the only route available on `checkout.session.completed`.

    Route 2 looks like trusting client input and is not: Stripe echoes back the
    value *we* set when creating the session, over an authenticated API call,
    inside a signature-verified event. An attacker who could set it would need
    to forge the signature, at which point the allowlist of things they can do
    is much longer than this.
    """
    if customer_id:
        subscription = db.scalars(
            select(Subscription).where(Subscription.stripe_customer_id == customer_id)
        ).one_or_none()
        if subscription is not None:
            return subscription.organization

    if client_reference_id:
        try:
            org_id = uuid.UUID(client_reference_id)
        except ValueError:
            logger.warning(
                "webhook client_reference_id is not a uuid",
                extra={"client_reference_id": client_reference_id},
            )
            return None
        return db.get(Organization, org_id)

    return None


def apply_snapshot(
    db: Session, org: Organization, snapshot: SubscriptionSnapshot
) -> PlanTier:
    """Write the mirror and set the org's plan. Returns the resulting plan.

    Order matters here too: `entitled_plan` is called first and is allowed to
    raise on an unknown price, BEFORE anything is written. A misconfiguration
    then leaves the database exactly as it was rather than half-updated.
    """
    plan = entitled_plan(snapshot)

    subscription = db.scalars(
        select(Subscription).where(Subscription.org_id == org.id)
    ).one_or_none()

    if subscription is None:
        subscription = Subscription(
            org_id=org.id, stripe_customer_id=snapshot.customer_id, plan=plan, status=""
        )
        db.add(subscription)

    subscription.stripe_customer_id = snapshot.customer_id
    subscription.stripe_subscription_id = snapshot.subscription_id
    # The plan this subscription PAYS FOR, which is not the same as the plan the
    # org is entitled to: a cancelled Pro subscription still says "pro" here
    # while the org sits on free. Storing the paid-for plan keeps the billing
    # record honest about history; `org.plan` is the live entitlement.
    subscription.plan = plan if plan is not PlanTier.FREE else subscription.plan
    subscription.status = snapshot.status
    subscription.current_period_end = snapshot.current_period_end
    subscription.cancel_at_period_end = snapshot.cancel_at_period_end

    org.plan = plan
    return plan


def handle_event(
    db: Session,
    provider: BillingProvider,
    *,
    event_id: str,
    event_type: str,
    customer_id: str | None,
    subscription_id: str | None,
    client_reference_id: str | None,
) -> str:
    """Apply one verified webhook event. Returns a short outcome label.

    The caller commits. Every write in here — the ledger claim, the mirror, the
    plan — belongs to one transaction, so a failure anywhere leaves nothing
    applied and Stripe's retry gets a clean attempt.

    Outcomes, all of which are 200s to Stripe:
      `duplicate`  already processed
      `ignored`    an event type we do not act on
      `unknown`    no org resolves — almost always another environment's event
      `applied`    the plan now reflects the vendor's current state
    """
    if event_type not in HANDLED_EVENT_TYPES:
        # Not claimed in the ledger: we did not act on it, so a later decision to
        # start handling this type should be able to process a redelivery.
        logger.debug("ignoring webhook event type", extra={"event_type": event_type})
        return "ignored"

    if not claim_event(db, event_id=event_id, event_type=event_type):
        return "duplicate"

    org = resolve_org(
        db, customer_id=customer_id, client_reference_id=client_reference_id
    )
    if org is None:
        logger.warning(
            "webhook event resolves to no organization",
            extra={"event_id": event_id, "event_type": event_type},
        )
        return "unknown"

    if subscription_id is None:
        logger.warning(
            "webhook event carries no subscription id",
            extra={"event_id": event_id, "event_type": event_type},
        )
        return "unknown"

    # Re-read rather than trusting the event body. Events arrive out of order,
    # and a stale `updated` delivered after a cancellation would otherwise
    # restore a plan the customer no longer has. This one round-trip is what
    # makes ordering stop mattering.
    snapshot = provider.fetch_subscription(subscription_id)
    plan = apply_snapshot(db, org, snapshot)

    # Recorded on the ledger row so an operator reading the table during an
    # incident can see which tenant each event touched.
    db.get(WebhookEvent, event_id).org_id = org.id

    logger.info(
        "billing event applied",
        extra={
            "event_id": event_id,
            "event_type": event_type,
            "org_id": str(org.id),
            "plan": str(plan),
            "status": snapshot.status,
        },
    )
    return "applied"


def period_end_iso(value: datetime | None) -> str | None:
    """Serialise a period end for the API. None stays None."""
    return value.isoformat() if value else None
