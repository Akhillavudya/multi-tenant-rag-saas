"""Billing endpoints: checkout, portal, subscription state, and the webhook.

**Two routers, because two completely different things are being served.**

    billing_router   POST /billing/checkout      Clerk session + owner role
                     POST /billing/portal        Clerk session + owner role
                     GET  /billing/subscription  Clerk session
    webhook_router   POST /billing/webhook       NO session — signature only

The split is the same shape as Phase 5's widget routers, and for the same
reason: Stripe cannot hold a Clerk session, so the webhook cannot sit behind
`require_org`. It is the only unauthenticated write path in this system, which
is why its authentication — the signature — is checked before anything else
happens and why `test_billing.py` spends four tests on payloads that must change
nothing.

**Owner-only for checkout and portal.** `Principal.is_owner` already exists and
its docstring already says "owners may delete bots and change billing". A member
who can start a subscription can commit their org to a recurring charge, and a
member who can open the portal can read every invoice the org has ever paid.

**Nothing here writes a plan except the webhook.** `POST /billing/checkout`
creates a Stripe session and returns a URL. It does not touch our database at
all. A request that merely *started* checkout has proven nothing — the browser
can be closed on the payment page — and writing optimistically would open a
window in which an org holds a plan it never paid for.
"""

from __future__ import annotations

import logging
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.schemas import (
    CheckoutCreate,
    CheckoutOut,
    PortalOut,
    SubscriptionOut,
)
from app.config import settings
from app.core.billing import UnknownPriceError, handle_event, price_for_plan
from app.db.base import get_db
from app.db.tables import Organization, PlanTier, Subscription
from app.providers.base import (
    BillingProvider,
    ProviderError,
    ProviderSignatureError,
)
from app.providers.factory import get_billing
from app.security.clerk import Principal, require_org, require_owner

logger = logging.getLogger(__name__)

DbSession = Annotated[Session, Depends(get_db)]
CurrentOrg = Annotated[Principal, Depends(require_org)]
CurrentOwner = Annotated[Principal, Depends(require_owner)]


def get_billing_provider() -> BillingProvider:
    """FastAPI dependency wrapping the factory.

    A dependency rather than a direct `get_billing()` call inside each handler,
    purely so tests can override it with the fake through
    `app.dependency_overrides`. Monkeypatching the factory would work too, and
    would also leak across tests via its `@cache`.
    """
    return get_billing()


BillingDep = Annotated[BillingProvider, Depends(get_billing_provider)]

billing_router = APIRouter(
    prefix="/billing", tags=["billing"], dependencies=[Depends(require_org)]
)
webhook_router = APIRouter(prefix="/billing", tags=["billing"])


# --------------------------------------------------------------------------
# Helpers
# --------------------------------------------------------------------------


def _organization(db: Session, principal: Principal) -> Organization:
    org = db.get(Organization, principal.org_id)
    if org is None:
        # The principal was resolved from a verified token against this same
        # database, so this is a data-integrity failure, not a bad request.
        raise HTTPException(status_code=500, detail="organization not found")
    return org


def _subscription(db: Session, org_id) -> Subscription | None:
    return db.scalars(
        select(Subscription).where(Subscription.org_id == org_id)
    ).one_or_none()


def _map_provider_error(exc: ProviderError) -> HTTPException:
    """Vendor failures become clean HTTP, never a stack trace.

    502 rather than 500 for a provider outage: the distinction tells an operator
    reading logs whether to look at our code or at Stripe's status page, and it
    is the difference between a page and a shrug.
    """
    logger.error("billing provider error", extra={"error": str(exc)})
    return HTTPException(
        status_code=502, detail="the billing provider is currently unavailable"
    )


# --------------------------------------------------------------------------
# Authenticated routes
# --------------------------------------------------------------------------


@billing_router.post("/checkout", response_model=CheckoutOut)
def create_checkout(
    payload: CheckoutCreate,
    db: DbSession,
    principal: CurrentOwner,
    billing: BillingDep,
) -> CheckoutOut:
    """Start a hosted payment flow. Writes nothing."""
    org = _organization(db, principal)
    plan = PlanTier(payload.plan)

    price_id = price_for_plan(plan)
    if price_id is None:
        # The schema already rejects "free", so reaching here means the price id
        # for a real plan is not configured — our problem, not the caller's.
        logger.error("no price configured for plan", extra={"plan": str(plan)})
        raise HTTPException(
            status_code=500, detail=f"no price is configured for the {plan} plan"
        )

    existing = _subscription(db, org.id)

    try:
        session = billing.create_checkout_session(
            price_id=price_id,
            # The authenticated org, never a value from the request body. This
            # is the only link between a payment and a tenant on a first
            # upgrade; taking it from the client would let anyone pay once and
            # upgrade somebody else's org.
            client_reference_id=str(org.id),
            success_url=f"{settings.frontend_base_url}/dashboard/billing?checkout=success",
            cancel_url=f"{settings.frontend_base_url}/dashboard/billing?checkout=cancelled",
            # Reuse the Stripe customer if this org has paid before, so a
            # returning customer keeps one card and one invoice history.
            customer_id=existing.stripe_customer_id if existing else None,
        )
    except ProviderError as exc:
        raise _map_provider_error(exc) from exc

    logger.info(
        "checkout session created",
        extra={"org_id": str(org.id), "plan": str(plan), "session_id": session.id},
    )
    return CheckoutOut(url=session.url)


@billing_router.post("/portal", response_model=PortalOut)
def create_portal(
    db: DbSession, principal: CurrentOwner, billing: BillingDep
) -> PortalOut:
    """Open Stripe's own subscription-management UI.

    Takes no request body at all — deliberately. A `customer_id` parameter here
    would be a lookup tool for anyone else's invoices; the id is read from the
    authenticated org's own row and there is no way to ask for another.
    """
    org = _organization(db, principal)
    subscription = _subscription(db, org.id)

    if subscription is None:
        # 409, not 404: the route exists and the caller is entitled to it, the
        # org just has no Stripe customer yet. The dashboard renders this as
        # "upgrade first" rather than as an error.
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="this organization has no billing account yet",
        )

    try:
        session = billing.create_portal_session(
            customer_id=subscription.stripe_customer_id,
            return_url=f"{settings.frontend_base_url}/dashboard/billing",
        )
    except ProviderError as exc:
        raise _map_provider_error(exc) from exc

    return PortalOut(url=session.url)


@billing_router.get("/subscription", response_model=SubscriptionOut)
def get_subscription(db: DbSession, principal: CurrentOrg) -> SubscriptionOut:
    """The org's plan, its billing state, and the caps that follow from it.

    `plan` and `limits` come from the ORG row, not from the subscription — the
    same column Phase 3 enforces. A dashboard that displayed the subscription's
    plan could show "Pro" for an org whose cancelled subscription still says pro
    while every cap is free-tier.
    """
    org = _organization(db, principal)
    subscription = _subscription(db, org.id)

    return SubscriptionOut(
        plan=org.plan,
        limits=org.limits,
        status=subscription.status if subscription else None,
        cancel_at_period_end=(
            subscription.cancel_at_period_end if subscription else False
        ),
        current_period_end=subscription.current_period_end if subscription else None,
    )


# --------------------------------------------------------------------------
# Webhook
# --------------------------------------------------------------------------


@webhook_router.post("/webhook", include_in_schema=False)
async def stripe_webhook(
    request: Request,
    db: DbSession,
    billing: BillingDep,
    stripe_signature: Annotated[str | None, Header()] = None,
) -> dict[str, object]:
    """Apply a verified billing event. The only writer of `organizations.plan`.

    **`async def` here, unlike every other handler in this app, for one reason:
    reading the RAW request body requires awaiting it.** The raw bytes are
    non-negotiable — the signature is computed over exactly what Stripe sent, so
    parsing the JSON and re-serialising it produces a different byte string
    (key order, whitespace, unicode escaping) and verification fails for reasons
    that look nothing like the cause. The blocking work is then handed to a
    threadpool so the sync SDK and sync `Session` cannot stall the event loop.

    **Every outcome is a 200 except a bad signature.** A 4xx or 5xx makes Stripe
    retry for three days, so it must be reserved for failures a retry could
    actually fix: an unrecognised customer never will, a misconfigured price id
    might once someone fixes `.env`.
    """
    payload = await request.body()

    if not stripe_signature:
        # 400 before any parsing. An unsigned body is not evidence of anything
        # and does not deserve the work of being read.
        raise HTTPException(status_code=400, detail="missing signature header")

    try:
        event = billing.parse_event(payload=payload, signature=stripe_signature)
    except ProviderSignatureError as exc:
        # Logged without the payload: an unverified body is attacker-controlled
        # and does not belong in our logs.
        logger.warning("rejected webhook with bad signature", extra={"error": str(exc)})
        raise HTTPException(
            status_code=400, detail="signature verification failed"
        ) from exc
    except ProviderError as exc:
        logger.warning("rejected malformed webhook", extra={"error": str(exc)})
        raise HTTPException(
            status_code=400, detail="malformed webhook payload"
        ) from exc

    def _apply() -> str:
        outcome = handle_event(
            db,
            billing,
            event_id=event.id,
            event_type=event.type,
            customer_id=event.customer_id,
            subscription_id=event.subscription_id,
            client_reference_id=event.client_reference_id,
        )
        # One commit for the ledger claim and the plan change together. If
        # anything above raised, `get_db`'s close rolls the whole thing back and
        # Stripe's retry gets a clean attempt at an unclaimed event.
        db.commit()
        return outcome

    try:
        outcome = await run_in_threadpool(_apply)
    except UnknownPriceError as exc:
        # 500 on purpose. This is our configuration being wrong, a retry after
        # someone fixes STRIPE_PRICE_* will succeed, and the alternative —
        # swallowing it — silently downgrades a paying customer.
        logger.error("webhook could not resolve a price", extra={"error": str(exc)})
        raise HTTPException(status_code=500, detail="price is not configured") from exc
    except ProviderError as exc:
        raise _map_provider_error(exc) from exc

    return {"received": True, "outcome": outcome, "duplicate": outcome == "duplicate"}
