"""The public widget surface: config endpoint and origin allowlist.

The fourth security-critical file written before its implementation (Hard Rule
#4), and the one covering the most exposed endpoint in the product.
`GET /widget/config` is fetched by an anonymous browser, on a website we have
never seen, using a credential printed in that site's HTML source. There is no
session, no user, and no second factor — the bot key is the entire input.

**Two properties are under test, and they fail differently.**

1. *Scope.* A key resolves to exactly one bot's configuration. This is the same
   property `test_bot_key.py` protects at the resolution layer; here it is
   checked at the HTTP layer, because a correct resolver wired into a careless
   handler is still a cross-tenant leak.

2. *Silence.* The response says as little as possible. A config endpoint is a
   tempting place to "just include" the org name, the plan, or the document
   count — every one of which publishes a fact about a paying business to
   anyone who opens the network tab. The leak tests below name each field
   explicitly so that adding one is a deliberate act with a failing test
   attached.

**On `allowed_domains`, stated honestly.** The value checked is browser-stamped
but client-relayed: `frame.html` is served from the API's own origin, so the
widget's requests are same-origin and carry no `Origin` header at all — the
frame forwards the embedding page's origin in `X-Widget-Origin` instead, taken
from the `event.origin` of the loader's postMessage. Within a browser using our
loader that value is honest. Someone who writes their own client controls every
header and can send anything.

So this allowlist bounds where a COPIED key can be pasted — the realistic abuse,
a competitor or a scraper embedding someone else's paid bot on their own page —
and it is not an authentication mechanism. The real limits on a stolen key
remain the per-key rate limit and the org's monthly cap, which is why those have
their own test files.
"""

import uuid
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.widget import WidgetSettings, origin_allowed, parse_widget_settings
from app.db.base import get_db
from app.db.tables import Chatbot, ChatbotStatus, Organization, PlanTier
from app.main import app
from app.security.bot_key import BOT_KEY_HEADER

CONFIG_URL = "/widget/config"


# --------------------------------------------------------------------------
# Fixtures
# --------------------------------------------------------------------------


@pytest.fixture
def widget_client(db_engine: Engine) -> Iterator[TestClient]:
    """A client wired to the in-memory database.

    Simpler than `test_chat.py`'s equivalent because nothing here streams: the
    config endpoint touches Postgres and nothing else — no vector store, no LLM,
    no rate limiter. Constructed without `with` so the app lifespan (which would
    build a real Qdrant client) never runs.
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


def make_org(
    db: Session, name: str = "Acme", plan: PlanTier = PlanTier.PRO
) -> Organization:
    organization = Organization(
        name=name, clerk_org_id=f"org_{uuid.uuid4().hex[:12]}", plan=plan
    )
    db.add(organization)
    db.commit()
    return organization


def make_bot(
    db: Session,
    organization: Organization,
    *,
    name: str = "Support",
    status: ChatbotStatus = ChatbotStatus.READY,
    settings: dict | None = None,
) -> Chatbot:
    chatbot = Chatbot(
        org_id=organization.id,
        name=name,
        embedding_model="stub",
        dimension=16,
        status=status,
        widget_settings=settings or {},
    )
    db.add(chatbot)
    db.commit()
    return chatbot


def headers(key: str, origin: str | None = None) -> dict[str, str]:
    sent = {BOT_KEY_HEADER: key}
    if origin is not None:
        sent["Origin"] = origin
    return sent


# --------------------------------------------------------------------------
# 1. Settings validation — the JSONB column has no shape of its own
# --------------------------------------------------------------------------


def test_empty_settings_produce_a_complete_config() -> None:
    """`{}` must render. Every bot created before Phase 5 has exactly that.

    If any field lacked a default, the first widget ever embedded would fail on
    a bot whose owner never opened the settings page — which is all of them.
    """
    settings = WidgetSettings()

    assert settings.greeting
    assert settings.launcher_label
    assert settings.accent.startswith("#")
    assert settings.position in {"left", "right"}
    assert settings.allowed_domains == []
    assert settings.show_branding is True


def test_malformed_stored_settings_fall_back_to_defaults() -> None:
    """Bad data in the column degrades; it does not 500.

    The person who could fix a hand-edited blob is the customer, and the person
    seeing the error is a stranger on their website. A default-styled bot is a
    far better outcome than a broken one.
    """
    assert parse_widget_settings({"accent": 42}).accent == WidgetSettings().accent
    assert parse_widget_settings({"position": "diagonal"}).position == "right"
    assert parse_widget_settings(None).greeting == WidgetSettings().greeting
    assert parse_widget_settings({"unknown_key": True}).greeting


def test_accent_must_be_a_hex_colour() -> None:
    """The accent is interpolated into a stylesheet inside the iframe.

    Constraining it to hex is what makes that interpolation incapable of
    carrying anything but a colour — `red; } body { display:none` is not a
    colour, and this is the layer that says so.
    """
    with pytest.raises(ValueError):
        WidgetSettings(accent="red; } body { display: none")

    assert WidgetSettings(accent="#fff").accent == "#fff"
    assert WidgetSettings(accent="#4F46E5").accent == "#4F46E5"


def test_suggested_questions_are_cleaned_and_capped() -> None:
    """A settings form with an empty fourth input must not render an empty chip,
    and a list of two hundred questions must not reach a customer's page."""
    settings = WidgetSettings(suggested_questions=["  What is X?  ", "", "   ", "Y?"])
    assert settings.suggested_questions == ["What is X?", "Y?"]

    with pytest.raises(ValueError):
        WidgetSettings(suggested_questions=["a", "b", "c", "d", "e"])


def test_domains_are_normalised_once_at_write_time() -> None:
    """Whatever the owner pasted becomes a bare lowercase hostname.

    Normalising here rather than on every request means the hot path compares
    two already-canonical strings — cheaper, and much harder to get subtly wrong
    under a deadline.
    """
    settings = WidgetSettings(
        allowed_domains=[
            "https://Example.COM/pricing?utm=x",
            "acme.io:8443",
            "  ",
            "example.com",  # duplicate of the first, after normalising
        ]
    )

    assert settings.allowed_domains == ["example.com", "acme.io"]


# --------------------------------------------------------------------------
# 2. The origin allowlist
# --------------------------------------------------------------------------


def test_an_empty_allowlist_permits_every_origin() -> None:
    """The default, and it has to be permissive.

    A brand-new key that only worked after its owner discovered a domain field
    would look broken, and the credential is public by design — secrecy was
    never the property being protected.
    """
    assert origin_allowed("https://anywhere.example", [])
    assert origin_allowed(None, [])


def test_a_listed_origin_is_allowed_and_others_are_not() -> None:
    assert origin_allowed("https://example.com", ["example.com"])
    assert origin_allowed("http://example.com:3000", ["example.com"])
    assert origin_allowed("https://EXAMPLE.com", ["example.com"])
    assert not origin_allowed("https://evil.test", ["example.com"])


def test_a_lookalike_domain_is_refused() -> None:
    """The bug this test exists for: `host.endswith("example.com")` also matches
    `notexample.com`, and that is a domain an attacker can simply buy for a few
    pounds. Matching is equality, or an explicit `*.` wildcard on a dot
    boundary — never a bare suffix.
    """
    assert not origin_allowed("https://notexample.com", ["example.com"])
    assert not origin_allowed("https://example.com.evil.test", ["example.com"])
    assert not origin_allowed("https://notacme.io", ["*.acme.io"])


def test_a_wildcard_covers_subdomains_and_the_bare_domain() -> None:
    assert origin_allowed("https://docs.acme.io", ["*.acme.io"])
    assert origin_allowed("https://acme.io", ["*.acme.io"])
    assert not origin_allowed("https://acme.io.evil.test", ["*.acme.io"])


def test_a_missing_origin_is_permitted() -> None:
    """It has to be. `Origin` is absent from server-side calls and from curl.

    Rejecting on absence would break the demo page and every integration test
    while stopping nobody: anything that can omit the header can forge it. This
    is a misuse limiter for browsers, not an authentication mechanism, and the
    test states that out loud so nobody later mistakes it for one.
    """
    assert origin_allowed(None, ["example.com"])
    assert origin_allowed("", ["example.com"])
    assert origin_allowed("null", ["example.com"])  # sandboxed iframe / file://


# --------------------------------------------------------------------------
# 3. GET /widget/config — authentication
# --------------------------------------------------------------------------


def test_config_requires_a_bot_key(widget_client: TestClient) -> None:
    assert widget_client.get(CONFIG_URL).status_code == 401


def test_an_unknown_key_gets_401(widget_client: TestClient) -> None:
    response = widget_client.get(CONFIG_URL, headers=headers("pk_not_a_real_key"))

    assert response.status_code == 401


def test_a_disabled_bot_serves_no_config(
    widget_client: TestClient, db: Session
) -> None:
    """403, not 401, and not a config.

    Disabling is how an owner switches a bot off without destroying its vectors.
    If the widget could still fetch a config it would render a launcher that
    fails on the first message — the worst of both outcomes.
    """
    bot = make_bot(db, make_org(db), status=ChatbotStatus.DISABLED)

    response = widget_client.get(CONFIG_URL, headers=headers(bot.public_key))

    assert response.status_code == 403


def test_a_draft_bot_serves_a_config(widget_client: TestClient, db: Session) -> None:
    """DRAFT means "nothing ingested yet", not "off" — it answers with the
    refusal sentence, which needs a rendered widget to be seen in."""
    bot = make_bot(db, make_org(db), status=ChatbotStatus.DRAFT)

    assert (
        widget_client.get(CONFIG_URL, headers=headers(bot.public_key)).status_code
        == 200
    )


# --------------------------------------------------------------------------
# 4. GET /widget/config — scope
# --------------------------------------------------------------------------


def test_config_comes_from_the_key_and_nothing_else(
    widget_client: TestClient, db: Session
) -> None:
    bot = make_bot(
        db,
        make_org(db),
        name="Acme Support",
        settings={"greeting": "Ask about billing", "accent": "#ff0000"},
    )

    body = widget_client.get(CONFIG_URL, headers=headers(bot.public_key)).json()

    assert body["name"] == "Acme Support"
    assert body["greeting"] == "Ask about billing"
    assert body["accent"] == "#ff0000"


def test_two_tenants_keys_return_their_own_config(
    widget_client: TestClient, db: Session
) -> None:
    """The cross-tenant case, stated symmetrically for the same reason
    `test_isolation.py` does: an implementation that returned the first row in
    the table would pass a one-tenant test."""
    first = make_bot(db, make_org(db, name="First"), name="First Bot")
    second = make_bot(db, make_org(db, name="Second"), name="Second Bot")

    first_body = widget_client.get(CONFIG_URL, headers=headers(first.public_key)).json()
    second_body = widget_client.get(
        CONFIG_URL, headers=headers(second.public_key)
    ).json()

    assert first_body["name"] == "First Bot"
    assert second_body["name"] == "Second Bot"


def test_config_takes_no_query_parameters(
    widget_client: TestClient, db: Session
) -> None:
    """A `?chatbot_id=` that was honoured would let one public key read every
    bot's configuration. Unknown parameters must be inert, not obeyed."""
    mine = make_bot(db, make_org(db, name="Mine"), name="Mine")
    theirs = make_bot(db, make_org(db, name="Theirs"), name="Theirs")

    body = widget_client.get(
        CONFIG_URL,
        params={"chatbot_id": str(theirs.id), "org_id": str(theirs.org_id)},
        headers=headers(mine.public_key),
    ).json()

    assert body["name"] == "Mine"


# --------------------------------------------------------------------------
# 5. GET /widget/config — what must NOT be in the response
# --------------------------------------------------------------------------


def test_config_publishes_nothing_operational(
    widget_client: TestClient, db: Session
) -> None:
    """Named field by field, so adding one is a deliberate act.

    This response is readable by anyone who opens the network tab on a
    customer's website. The org id, the plan, the model, the system prompt and
    the document count are all facts about someone's business, and none of them
    are needed to draw a chat bubble.
    """
    organization = make_org(db)
    bot = make_bot(db, organization)

    body = widget_client.get(CONFIG_URL, headers=headers(bot.public_key)).json()

    assert set(body) == {
        "name",
        "greeting",
        "launcher_label",
        "accent",
        "position",
        "suggested_questions",
        "show_branding",
    }


def test_config_does_not_echo_the_key_or_the_prompt(
    widget_client: TestClient, db: Session
) -> None:
    """The system prompt is the customer's actual product — their tone, their
    rules, their escalation policy. It is not a public asset."""
    organization = make_org(db)
    bot = make_bot(db, organization)
    bot.system_prompt = "You are Acme's support agent. Never mention competitors."
    db.commit()

    text = widget_client.get(CONFIG_URL, headers=headers(bot.public_key)).text

    assert bot.public_key not in text
    assert "competitors" not in text
    assert str(organization.id) not in text
    assert organization.clerk_org_id not in text


# --------------------------------------------------------------------------
# 6. Origin enforcement, on the endpoints that matter
# --------------------------------------------------------------------------


def test_an_unlisted_origin_is_refused(widget_client: TestClient, db: Session) -> None:
    bot = make_bot(
        db, make_org(db), settings={"allowed_domains": ["https://acme.example"]}
    )

    refused = widget_client.get(
        CONFIG_URL, headers=headers(bot.public_key, "https://evil.test")
    )
    allowed = widget_client.get(
        CONFIG_URL, headers=headers(bot.public_key, "https://acme.example")
    )

    assert refused.status_code == 403
    assert allowed.status_code == 200


def test_origin_enforcement_also_covers_chat(
    widget_client: TestClient, db: Session
) -> None:
    """The load-bearing half of the feature.

    An allowlist that guards the config endpoint but not `/widget/chat` is
    decoration: the config is cosmetic, the chat endpoint is what spends the
    customer's quota. It holds because both routes authenticate through the same
    `require_bot` dependency — which is exactly why the check lives there and
    not in a handler.
    """
    bot = make_bot(db, make_org(db), settings={"allowed_domains": ["acme.example"]})

    response = widget_client.post(
        "/widget/chat",
        json={"question": "hello"},
        headers=headers(bot.public_key, "https://evil.test"),
    )

    assert response.status_code == 403


def test_the_widget_header_is_what_the_allowlist_actually_checks(
    widget_client: TestClient, db: Session
) -> None:
    """The bug this test exists for, and it is a subtle one.

    `frame.html` is served from the API's own origin, so every request the chat
    UI makes back to the API is SAME-ORIGIN — and browsers send no `Origin`
    header on a same-origin request. An allowlist that read only `Origin` would
    therefore never fire for the widget itself. It would look implemented,
    pass a hand-written curl test, and do nothing in production.

    The frame forwards the embedding page's origin in `X-Widget-Origin`, taken
    from the browser-stamped `event.origin` of the loader's postMessage. This
    asserts the header is the one that decides.
    """
    bot = make_bot(db, make_org(db), settings={"allowed_domains": ["acme.example"]})
    key = bot.public_key

    refused = widget_client.get(
        CONFIG_URL,
        headers={BOT_KEY_HEADER: key, "X-Widget-Origin": "https://evil.test"},
    )
    allowed = widget_client.get(
        CONFIG_URL,
        headers={BOT_KEY_HEADER: key, "X-Widget-Origin": "https://acme.example"},
    )

    assert refused.status_code == 403
    assert allowed.status_code == 200


def test_the_widget_header_wins_over_origin(
    widget_client: TestClient, db: Session
) -> None:
    """When both are present, the forwarded one decides.

    They answer different questions: `Origin` is whoever made the HTTP call
    (for the widget, the API's own frame), while `X-Widget-Origin` is the page
    the visitor is actually looking at — which is what the owner listed.
    """
    bot = make_bot(db, make_org(db), settings={"allowed_domains": ["acme.example"]})

    response = widget_client.get(
        CONFIG_URL,
        headers={
            BOT_KEY_HEADER: bot.public_key,
            "Origin": "https://acme.example",
            "X-Widget-Origin": "https://evil.test",
        },
    )

    assert response.status_code == 403


def test_a_refused_origin_does_not_confirm_the_key(
    widget_client: TestClient, db: Session
) -> None:
    """The 403 body must not leak the bot's name or settings to a site that was
    just told it may not embed this bot."""
    bot = make_bot(
        db,
        make_org(db),
        name="Secret Internal Bot",
        settings={"allowed_domains": ["acme.example"]},
    )

    text = widget_client.get(
        CONFIG_URL, headers=headers(bot.public_key, "https://evil.test")
    ).text

    assert "Secret Internal Bot" not in text


# --------------------------------------------------------------------------
# 7. Branding is a plan feature, enforced server-side
# --------------------------------------------------------------------------


def test_a_free_plan_cannot_switch_off_branding(
    widget_client: TestClient, db: Session
) -> None:
    """`show_branding: false` in the column is not enough — the plan decides.

    Same principle as every limit in Phase 3: the client is told what to render,
    but the entitlement is resolved server-side from the org row. A customer who
    edits the stored value, or a widget that ignores the flag, changes nothing
    that we serve.
    """
    free_bot = make_bot(
        db,
        make_org(db, name="Free Co", plan=PlanTier.FREE),
        settings={"show_branding": False},
    )
    paid_bot = make_bot(
        db,
        make_org(db, name="Pro Co", plan=PlanTier.PRO),
        settings={"show_branding": False},
    )

    free = widget_client.get(CONFIG_URL, headers=headers(free_bot.public_key)).json()
    paid = widget_client.get(CONFIG_URL, headers=headers(paid_bot.public_key)).json()

    assert free["show_branding"] is True
    assert paid["show_branding"] is False


# --------------------------------------------------------------------------
# 8. Writing settings back
# --------------------------------------------------------------------------


def test_a_partial_update_still_stores_a_complete_object() -> None:
    """The trap in `model_dump(exclude_unset=True)`, caught here.

    `exclude_unset` propagates INTO nested models. A settings form that sends
    only the field it changed would therefore persist only that field, silently
    dropping the greeting, the allowlist and everything else — and because the
    read path fills defaults, the loss would not show up until someone noticed
    their allowed domains had quietly emptied.

    `api/chatbots.update_chatbot` re-dumps the validated model for exactly this
    reason. This asserts the shape it relies on.
    """
    from app.api.schemas import ChatbotUpdate

    payload = ChatbotUpdate.model_validate({"widget_settings": {"accent": "#fff"}})

    # What the generic loop would have stored: one key.
    assert payload.model_dump(exclude_unset=True)["widget_settings"] == {
        "accent": "#fff"
    }

    # What the handler actually stores: every key, defaults filled in.
    stored = payload.widget_settings.model_dump()
    assert set(stored) == set(WidgetSettings.model_fields)
    assert stored["accent"] == "#fff"
    assert stored["greeting"] == WidgetSettings().greeting


# --------------------------------------------------------------------------
# 9. The static assets a customer actually pastes
# --------------------------------------------------------------------------


def test_the_loader_is_served_unauthenticated(widget_client: TestClient) -> None:
    """`loader.js` is fetched by a `<script>` tag, which cannot send a header.

    Serving it without authentication is therefore not a lapse — it is the only
    way a script tag can work. The file itself contains no secret: the bot key
    is supplied by the customer's own HTML, and the script is identical for
    every tenant.
    """
    response = widget_client.get("/widget/loader.js")

    assert response.status_code == 200
    assert "javascript" in response.headers["content-type"]


def test_the_frame_is_served_and_is_html(widget_client: TestClient) -> None:
    response = widget_client.get("/widget/frame.html")

    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]


def test_the_frame_may_be_embedded_cross_origin(widget_client: TestClient) -> None:
    """The whole product depends on this page loading inside someone else's
    site, so it must NOT carry `X-Frame-Options: DENY` or a restrictive
    `frame-ancestors`. A default security header applied app-wide later would
    break every customer's widget silently; this test is the tripwire.
    """
    headers_out = widget_client.get("/widget/frame.html").headers

    assert headers_out.get("x-frame-options") is None
