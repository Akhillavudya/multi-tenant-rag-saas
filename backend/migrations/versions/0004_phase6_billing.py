"""Phase 6: subscriptions and the webhook event ledger.

Revision ID: 0004_phase6_billing
Revises: 0003_phase5_widget
Create Date: 2026-08-01

Hand-written like every migration in this project, and verified the same way:

    docker compose up -d postgres
    alembic upgrade head
    alembic check          # clean exit == this file and db/tables.py agree

**Purely additive.** Two new tables, no existing table touched, no column
altered. That makes it safe to apply well before the Phase 6 code ships — the
deploy order you want is migration first, code second, and additive migrations
are the ones you can run at any time because nothing running reads them yet.

**`plan_tier` is reused, not recreated.** PostgreSQL enums are schema objects
that outlive the tables using them, and `plan_tier` was created back in 0001.
Emitting `sa.Enum(...)` again here would make SQLAlchemy try to `CREATE TYPE` a
second time and fail with "type plan_tier already exists". The fix is
`postgresql.ENUM(..., create_type=False)`: reference the existing type, do not
define it. This is the single most common Alembic-with-enums trap, and it only
shows up on the *second* migration that uses a given type — so it is invisible
until it is not.

For the same reason `downgrade()` does NOT drop `plan_tier`: `organizations.plan`
still uses it. A downgrade that drops a type another table depends on either
errors or cascades, and both are worse than leaving it.

**`subscription_status` is deliberately NOT an enum type.** `subscriptions.status`
is a plain `VARCHAR(32)` because the vocabulary is Stripe's, not ours — see the
`SubscriptionStatus` docstring in `db/tables.py`. If Stripe introduces a status
we have never heard of, a `VARCHAR` stores it and the org falls back to free; an
enum would reject it, 500 the webhook, and freeze every billing change for the
three days Stripe spends retrying.
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0004_phase6_billing"
down_revision = "0003_phase5_widget"
branch_labels = None
depends_on = None

# The plan enum already exists (0001). `create_type=False` references it
# without attempting to define it again.
_plan_tier = postgresql.ENUM(
    "free", "pro", "business", name="plan_tier", create_type=False
)


def upgrade() -> None:
    op.create_table(
        "subscriptions",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("org_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("stripe_customer_id", sa.String(length=120), nullable=False),
        sa.Column("stripe_subscription_id", sa.String(length=120), nullable=True),
        sa.Column("plan", _plan_tier, nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("current_period_end", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "cancel_at_period_end",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
        # CASCADE: deleting an org removes its billing mirror. The Stripe-side
        # objects are NOT removed by this — cancelling in Stripe is a separate,
        # deliberate action, and a DELETE here must never be the thing that
        # stops someone being charged.
        sa.ForeignKeyConstraint(["org_id"], ["organizations.id"], ondelete="CASCADE"),
    )
    # Unique rather than plain indexes, all three. org_id enforces one-row-per-org
    # against two webhooks arriving in parallel; the Stripe ids are how an event
    # finds its way home, and two rows claiming the same customer would make that
    # lookup ambiguous at exactly the wrong moment.
    op.create_index("ix_subscriptions_org_id", "subscriptions", ["org_id"], unique=True)
    op.create_index(
        "ix_subscriptions_stripe_customer_id",
        "subscriptions",
        ["stripe_customer_id"],
        unique=True,
    )
    op.create_index(
        "ix_subscriptions_stripe_subscription_id",
        "subscriptions",
        ["stripe_subscription_id"],
        unique=True,
    )
    op.create_index("ix_subscriptions_status", "subscriptions", ["status"])

    op.create_table(
        "webhook_events",
        # Stripe's own `evt_...` id is the primary key. That is the whole
        # idempotency mechanism: a duplicate delivery loses this INSERT, the
        # transaction rolls back, and nothing is applied twice.
        sa.Column("id", sa.String(length=120), nullable=False),
        sa.Column("event_type", sa.String(length=80), nullable=False),
        sa.Column("org_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column(
            "received_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
        # SET NULL, not CASCADE: if an org is deleted we still must not
        # reprocess its events, so the ledger row has to survive the org.
        sa.ForeignKeyConstraint(["org_id"], ["organizations.id"], ondelete="SET NULL"),
    )
    op.create_index("ix_webhook_events_org_id", "webhook_events", ["org_id"])
    # Supports the eventual retention sweep (DELETE WHERE received_at < ...).
    op.create_index("ix_webhook_events_received_at", "webhook_events", ["received_at"])


def downgrade() -> None:
    # Indexes go with their tables; only the tables need dropping explicitly.
    op.drop_table("webhook_events")
    op.drop_table("subscriptions")
    # `plan_tier` is intentionally left in place — organizations.plan still
    # uses it. See the module docstring.
