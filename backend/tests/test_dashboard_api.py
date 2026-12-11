"""Phase 4.4–4.6 dashboard endpoints — written before the endpoints (rule 4).

Four read/write surfaces the dashboard needs and Phase 3 did not provide:

- `GET  /api/bots/providers`          — the model picker's options (4.5)
- `POST /api/bots/{id}/rotate-key`    — regenerate the widget key (4.5)
- `GET  /api/conversations`           — org-wide inbox, filterable by bot (4.4)
- `GET  /api/bots/usage/daily`        — the usage trend chart (4.6)

Three of the four are tenant-scoped reads or a credential change, so most of
this file is the same question asked four ways: can org A see or touch
anything of org B's? A dashboard feature that leaks across tenants is not a
feature with a bug, it is a breach with a UI.
"""

import uuid
from collections.abc import Iterator
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.db.base import get_db
from app.db.tables import (
    Channel,
    Chatbot,
    ChatbotStatus,
    Conversation,
    Message,
    MessageRole,
    Organization,
    PlanTier,
    User,
    UserRole,
    generate_public_key,
)
from app.main import app
from app.providers.factory import available_llms
from app.security.bot_key import BOT_KEY_HEADER
from app.security.clerk import Principal, require_org

# --------------------------------------------------------------------------
# Fixtures
# --------------------------------------------------------------------------


@dataclass
class Tenant:
    organization: Organization
    chatbot: Chatbot

    def principal(self, role: UserRole = UserRole.OWNER) -> Principal:
        return Principal(
            org_id=self.organization.id,
            clerk_org_id=f"org_{self.organization.name}",
            clerk_user_id=f"user_{self.organization.name}",
            role=role,
        )


def _seed_tenant(db: Session, name: str) -> Tenant:
    organization = Organization(
        name=name, clerk_org_id=f"org_{name}", plan=PlanTier.FREE
    )
    db.add(organization)
    db.flush()
    db.add(
        User(clerk_user_id=f"user_{name}", org_id=organization.id, role=UserRole.OWNER)
    )
    chatbot = Chatbot(
        org_id=organization.id,
        name=f"{name}-bot",
        embedding_model="BAAI/bge-small-en-v1.5",
        dimension=384,
        status=ChatbotStatus.READY,
        public_key=generate_public_key(),
    )
    db.add(chatbot)
    db.commit()
    return Tenant(organization=organization, chatbot=chatbot)


def _seed_conversation(
    db: Session,
    tenant: Tenant,
    question: str,
    *,
    when: datetime | None = None,
    channel: Channel = Channel.WIDGET,
) -> Conversation:
    """One question/answer exchange, stamped at `when`."""
    when = when or datetime.now(UTC)
    conversation = Conversation(
        org_id=tenant.organization.id,
        chatbot_id=tenant.chatbot.id,
        channel=channel,
        started_at=when,
        last_message_at=when,
    )
    db.add(conversation)
    db.flush()
    db.add_all(
        [
            Message(
                org_id=tenant.organization.id,
                conversation_id=conversation.id,
                role=MessageRole.USER,
                content=question,
                created_at=when,
            ),
            Message(
                org_id=tenant.organization.id,
                conversation_id=conversation.id,
                role=MessageRole.ASSISTANT,
                content="an answer",
                created_at=when,
            ),
        ]
    )
    db.commit()
    return conversation


@pytest.fixture
def acme(db: Session) -> Tenant:
    return _seed_tenant(db, "acme")


@pytest.fixture
def globex(db: Session) -> Tenant:
    """The other tenant — the one whose data must never appear."""
    return _seed_tenant(db, "globex")


@pytest.fixture
def api(db_engine: Engine) -> Iterator[TestClient]:
    """A client on the in-memory database, signed in as nobody yet.

    Tests choose who they are with `sign_in`, so the identity under test is
    visible in the test body rather than hidden in a fixture name.
    """
    factory = sessionmaker(bind=db_engine, autoflush=False, expire_on_commit=False)

    def override_get_db() -> Iterator[Session]:
        session = factory()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()


def sign_in(principal: Principal) -> None:
    # `require_owner` depends on `require_org`, so overriding the base
    # dependency is enough for both — the role check still runs for real.
    app.dependency_overrides[require_org] = lambda: principal


# --------------------------------------------------------------------------
# GET /api/bots/providers  (4.5 model picker)
# --------------------------------------------------------------------------


def test_providers_lists_exactly_what_the_factory_can_build(
    api: TestClient, acme: Tenant
) -> None:
    """The picker must never offer a name the backend would ignore."""
    sign_in(acme.principal())

    response = api.get("/api/bots/providers")

    assert response.status_code == 200
    body = response.json()
    assert body["llm"]["available"] == available_llms()
    assert body["llm"]["default"] in available_llms()


def test_providers_requires_a_session(api: TestClient) -> None:
    assert api.get("/api/bots/providers").status_code in (401, 403)


def test_an_unknown_llm_override_is_rejected_on_save(
    api: TestClient, acme: Tenant
) -> None:
    """`resolve_llm` would silently ignore it at chat time; the settings form
    should say so at save time instead of letting the owner believe it took."""
    sign_in(acme.principal())

    response = api.patch(
        f"/api/bots/{acme.chatbot.id}",
        json={"model_overrides": {"llm_provider": "gpt-17-ultra"}},
    )

    assert response.status_code == 422


def test_a_known_llm_override_is_saved(api: TestClient, acme: Tenant) -> None:
    sign_in(acme.principal())
    choice = available_llms()[0]

    response = api.patch(
        f"/api/bots/{acme.chatbot.id}",
        json={"model_overrides": {"llm_provider": choice}},
    )

    assert response.status_code == 200
    assert response.json()["model_overrides"] == {"llm_provider": choice}


# --------------------------------------------------------------------------
# POST /api/bots/{id}/rotate-key  (4.5 regenerate widget key)
# --------------------------------------------------------------------------


def test_rotating_issues_a_new_key(api: TestClient, acme: Tenant) -> None:
    sign_in(acme.principal())
    old_key = acme.chatbot.public_key

    response = api.post(f"/api/bots/{acme.chatbot.id}/rotate-key")

    assert response.status_code == 200
    new_key = response.json()["public_key"]
    assert new_key != old_key
    assert new_key.startswith(old_key.split("_")[0])


def test_the_old_key_stops_working_immediately(api: TestClient, acme: Tenant) -> None:
    """The whole point of rotation: a leaked key is dead the moment you click."""
    sign_in(acme.principal())
    old_key = acme.chatbot.public_key

    new_key = api.post(f"/api/bots/{acme.chatbot.id}/rotate-key").json()["public_key"]

    assert (
        api.get("/widget/config", headers={BOT_KEY_HEADER: old_key}).status_code == 401
    )
    assert (
        api.get("/widget/config", headers={BOT_KEY_HEADER: new_key}).status_code == 200
    )


def test_a_member_cannot_rotate(api: TestClient, acme: Tenant) -> None:
    """Rotation breaks every live embed until the snippet is re-pasted — an
    owner's decision, like deleting the bot."""
    sign_in(acme.principal(UserRole.MEMBER))

    response = api.post(f"/api/bots/{acme.chatbot.id}/rotate-key")

    assert response.status_code == 403


def test_cannot_rotate_another_orgs_key(
    api: TestClient, acme: Tenant, globex: Tenant, db: Session
) -> None:
    sign_in(acme.principal())
    globex_key = globex.chatbot.public_key

    response = api.post(f"/api/bots/{globex.chatbot.id}/rotate-key")

    assert response.status_code == 404
    db.expire_all()
    assert db.get(Chatbot, globex.chatbot.id).public_key == globex_key


# --------------------------------------------------------------------------
# GET /api/conversations  (4.4 inbox)
# --------------------------------------------------------------------------


def test_inbox_lists_only_my_orgs_conversations(
    api: TestClient, acme: Tenant, globex: Tenant, db: Session
) -> None:
    mine = _seed_conversation(db, acme, "acme question")
    _seed_conversation(db, globex, "globex secret")
    sign_in(acme.principal())

    response = api.get("/api/conversations")

    assert response.status_code == 200
    rows = response.json()
    assert [row["id"] for row in rows] == [str(mine.id)]
    assert "globex secret" not in response.text


def test_inbox_rows_carry_what_the_list_renders(
    api: TestClient, acme: Tenant, db: Session
) -> None:
    """Bot name, message count and first question — so the list needs no
    per-row follow-up request (the N+1 the per-bot endpoint warns about)."""
    _seed_conversation(db, acme, "How do refunds work?")
    sign_in(acme.principal())

    row = api.get("/api/conversations").json()[0]

    assert row["chatbot_name"] == "acme-bot"
    assert row["message_count"] == 2
    assert row["preview"] == "How do refunds work?"
    assert row["channel"] == "widget"


def test_inbox_is_newest_activity_first(
    api: TestClient, acme: Tenant, db: Session
) -> None:
    now = datetime.now(UTC)
    old = _seed_conversation(db, acme, "old", when=now - timedelta(days=2))
    new = _seed_conversation(db, acme, "new", when=now)
    sign_in(acme.principal())

    ids = [row["id"] for row in api.get("/api/conversations").json()]

    assert ids == [str(new.id), str(old.id)]


def test_inbox_filters_by_bot(api: TestClient, acme: Tenant, db: Session) -> None:
    other_bot = Chatbot(
        org_id=acme.organization.id,
        name="second",
        embedding_model="BAAI/bge-small-en-v1.5",
        dimension=384,
        public_key=generate_public_key(),
    )
    db.add(other_bot)
    db.commit()
    _seed_conversation(db, acme, "first bot")
    second = Tenant(organization=acme.organization, chatbot=other_bot)
    wanted = _seed_conversation(db, second, "second bot")
    sign_in(acme.principal())

    rows = api.get(
        "/api/conversations", params={"chatbot_id": str(other_bot.id)}
    ).json()

    assert [row["id"] for row in rows] == [str(wanted.id)]


def test_inbox_filter_on_another_orgs_bot_is_404(
    api: TestClient, acme: Tenant, globex: Tenant, db: Session
) -> None:
    """A forged filter must not become a read path. 404, not an empty list:
    an empty 200 would confirm the id parses and is worth trying elsewhere."""
    _seed_conversation(db, globex, "globex secret")
    sign_in(acme.principal())

    response = api.get(
        "/api/conversations", params={"chatbot_id": str(globex.chatbot.id)}
    )

    assert response.status_code == 404
    assert "globex secret" not in response.text


def test_inbox_hides_threads_with_no_messages(
    api: TestClient, acme: Tenant, db: Session
) -> None:
    """A turn that fails is refunded and stores no messages, but its
    conversation row already exists. Listing it would show the owner an empty
    "No question recorded" thread for something that never happened."""
    real = _seed_conversation(db, acme, "a real question")
    db.add(
        Conversation(
            org_id=acme.organization.id,
            chatbot_id=acme.chatbot.id,
            channel=Channel.WIDGET,
        )
    )
    db.commit()
    sign_in(acme.principal())

    rows = api.get("/api/conversations").json()

    assert [row["id"] for row in rows] == [str(real.id)]


def test_inbox_page_size_is_capped(api: TestClient, acme: Tenant) -> None:
    sign_in(acme.principal())

    assert api.get("/api/conversations", params={"limit": 10_000}).status_code == 422


# --------------------------------------------------------------------------
# GET /api/bots/usage/daily  (4.6 trend chart)
# --------------------------------------------------------------------------


def test_daily_usage_counts_my_questions_per_day(
    api: TestClient, acme: Tenant, globex: Tenant, db: Session
) -> None:
    today = datetime.now(UTC).replace(hour=12, minute=0, second=0, microsecond=0)
    _seed_conversation(db, acme, "a", when=today)
    _seed_conversation(db, acme, "b", when=today)
    _seed_conversation(db, acme, "c", when=today - timedelta(days=1))
    _seed_conversation(db, globex, "noise", when=today)
    sign_in(acme.principal())

    response = api.get("/api/bots/usage/daily", params={"days": 7})

    assert response.status_code == 200
    days = response.json()["days"]
    by_date = {day["date"]: day["messages"] for day in days}
    assert by_date[today.date().isoformat()] == 2  # globex's message excluded
    assert by_date[(today - timedelta(days=1)).date().isoformat()] == 1


def test_daily_usage_has_one_row_per_day_including_quiet_ones(
    api: TestClient, acme: Tenant
) -> None:
    """Zero-filled server-side: a chart with gaps for quiet days draws a line
    straight across them and lies about the trend."""
    sign_in(acme.principal())

    days = api.get("/api/bots/usage/daily", params={"days": 14}).json()["days"]

    assert len(days) == 14
    assert all(day["messages"] == 0 for day in days)
    assert days[-1]["date"] == datetime.now(UTC).date().isoformat()
    assert [day["date"] for day in days] == sorted(day["date"] for day in days)


def test_daily_usage_window_is_bounded(api: TestClient, acme: Tenant) -> None:
    sign_in(acme.principal())

    assert api.get("/api/bots/usage/daily", params={"days": 5000}).status_code == 422


def test_route_order_keeps_static_paths_reachable(
    api: TestClient, acme: Tenant
) -> None:
    """`/providers` and `/usage/daily` must be declared before `/{chatbot_id}`,
    or FastAPI tries to parse them as UUIDs and answers 422."""
    sign_in(acme.principal())

    assert api.get("/api/bots/providers").status_code == 200
    assert api.get("/api/bots/usage/daily").status_code == 200
    assert api.get(f"/api/bots/{uuid.uuid4()}").status_code == 404
