"""Phase 5: per-chatbot widget settings.

Revision ID: 0003_phase5_widget
Revises: 0002_phase3_chat
Create Date: 2026-07-27

One column. Hand-written like 0001 and 0002, for the same reason —
`--autogenerate` diffs against a live database — and verified the same way:

    docker compose up -d postgres
    alembic upgrade head
    alembic check          # clean exit == this file and db/tables.py agree

**Why this is safe to apply before the Phase 5 code ships.**

The column is additive, has a server default, and nothing currently running
reads or writes it. That is the deploy order you want: migration first, code
second. A new pod booting against an old schema crashes on its first query; an
old pod running against a new schema simply ignores a column it has never heard
of.

**Why `server_default` is not optional here.**

`chatbots` already has rows. `ALTER TABLE ... ADD COLUMN ... NOT NULL` with no
default is rejected outright by PostgreSQL when the table is non-empty — there
would be nothing to put in the existing rows. The default is what makes this a
single statement rather than the three-step dance (add nullable, backfill, set
not null) that a defaulted column does not need.

Since PostgreSQL 11 this is also cheap: adding a column with a constant default
rewrites the table's catalog entry, not its rows, so it does not block on a
table full of chatbots.

No enum types are created here, so — unlike 0001 and 0002 — `downgrade()` has
nothing to clean up beyond the column itself.
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0003_phase5_widget"
down_revision = "0002_phase3_chat"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "chatbots",
        sa.Column(
            "widget_settings",
            # JSONB, matching `JSON_COLUMN` in db/tables.py. The SQLite variant
            # declared there is a test-only concern — migrations never run
            # against SQLite in this project, so the Postgres type is emitted
            # directly.
            postgresql.JSONB(astext_type=sa.Text()),
            server_default="{}",
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_column("chatbots", "widget_settings")
