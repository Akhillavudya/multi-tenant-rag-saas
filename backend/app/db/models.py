"""Model registry — the single import surface for Alembic.

Alembic's autogenerate only sees models that have actually been imported into
the process. This module imports them all, and `migrations/env.py` imports this
module. Adding a model therefore means adding one import line here, and nothing
else, forever.

Phase 2: Organization, User, Chatbot, Document. Phase 3: Conversation, Message,
UsageRecord. Phase 6: Subscription, WebhookEvent — completing PLAN §4.

Strictly speaking this list is documentation rather than wiring: importing any
one name from `app.db.tables` executes that module, which registers every mapper
on `Base.metadata`. Keeping it complete anyway, because the day someone splits
`tables.py` into a package is the day the difference starts to matter.
"""

from app.db.base import Base

# The noqa is required: these imports look "unused" to the linter, but the
# import itself is the point — it registers the model on Base.metadata.
from app.db.tables import (  # noqa: F401
    ACTIVE_SUBSCRIPTION_STATUSES,
    Channel,
    Chatbot,
    ChatbotStatus,
    Conversation,
    Document,
    DocumentStatus,
    Message,
    MessageRole,
    Organization,
    PlanTier,
    SourceType,
    Subscription,
    SubscriptionStatus,
    UsageRecord,
    User,
    UserRole,
    WebhookEvent,
)

__all__ = [
    "ACTIVE_SUBSCRIPTION_STATUSES",
    "Base",
    "Channel",
    "Chatbot",
    "ChatbotStatus",
    "Conversation",
    "Document",
    "DocumentStatus",
    "Message",
    "MessageRole",
    "Organization",
    "PlanTier",
    "SourceType",
    "Subscription",
    "SubscriptionStatus",
    "UsageRecord",
    "User",
    "UserRole",
    "WebhookEvent",
]
