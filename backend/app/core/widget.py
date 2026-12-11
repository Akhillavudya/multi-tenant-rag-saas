"""Widget appearance settings: the shape of a schemaless column.

`chatbots.widget_settings` is JSONB, which means the DATABASE validates nothing
— it will happily store `{"accent": 42}`. This module is the only thing that
stops that value reaching a customer's website. Settings are validated on the
way in (the dashboard's PATCH), on the way out (the config endpoint), and
whenever the request path reads them for an authorization decision.

**Why this lives in `core/` and not in `api/schemas.py`.**

Because `security/bot_key.py` needs it. The origin allowlist is stored in this
blob and enforced during authentication, and a security module importing from
the HTTP layer is a dependency pointing the wrong way — the layer that decides
who you are must not sit downstream of the layer that formats JSON. `core/` is
where both the API and the security layer are allowed to reach.

`api/schemas.py` re-exports `WidgetSettings` so request/response models can use
it by its natural name; `WidgetConfigOut` — a pure wire format with no meaning
outside HTTP — stays over there.

**Two rules every field here obeys.**

1. Everything is PUBLIC. `GET /widget/config` serves it to anonymous visitors on
   websites we have never seen. Nothing belongs here that an owner would not
   print on their own homepage.
2. Everything is APPEARANCE. Not one field changes what the model does, what it
   costs, or what it can see. `top_k`, `max_tokens`, `system_prompt` and
   provider choice deliberately live elsewhere — a knob rendered by a browser is
   a knob a browser can be made to lie about.
"""

from typing import Annotated, Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, field_validator

# A CSS hex colour, three or six digits. Validated with a pattern rather than
# accepted as a free string because this value is interpolated into a stylesheet
# inside the widget iframe: constraining it to hex is what makes that
# interpolation incapable of carrying anything but a colour.
HexColor = Annotated[
    str, Field(pattern=r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$", max_length=7)
]


class WidgetSettings(BaseModel):
    """How one chatbot looks and behaves when embedded on a customer's site.

    Every field has a default, and that is load-bearing: a bot created before
    this column existed has `{}` in it, and `WidgetSettings()` must be a
    complete, renderable configuration. The widget is never handed a partial
    object it has to guess about.
    """

    # `extra="forbid"` for the same reason every inbound model in this codebase
    # uses it: an unexpected field becomes a 422 rather than a shrug. A typo'd
    # `acccent` that is silently ignored is a support ticket about a colour that
    # "won't save".
    model_config = ConfigDict(extra="forbid")

    # The first thing a visitor reads. Short by design — a paragraph in a 380px
    # bubble is a wall, and the greeting's job is to say what this bot knows
    # about, not to explain the company.
    greeting: str = Field(
        default="Hi! Ask me anything — I answer from our documentation.",
        max_length=300,
    )

    # The text beside the closed bubble, and also the launcher's accessible
    # name. Never allowed to be empty: an icon-only button with no label is
    # invisible to a screen reader.
    launcher_label: str = Field(default="Chat with us", min_length=1, max_length=40)

    accent: HexColor = "#4F46E5"

    # Which corner. Two values because there are two corners; a free-form CSS
    # offset would let a settings form push the launcher off-screen.
    position: Literal["right", "left"] = "right"

    # Starter chips shown above the composer while the thread is empty. Capped
    # at four: this is the widest the bubble shows without scrolling, and an
    # uncapped list is a settings form that can break a customer's own page.
    suggested_questions: list[str] = Field(default_factory=list, max_length=4)

    # Hostnames permitted to embed this bot, matched against the browser's
    # `Origin` header. EMPTY MEANS ANY, which is the correct default for a
    # credential that is public by design — a new key that only worked after its
    # owner found a domain field would look broken.
    #
    # See `origin_allowed` for what this does and does not defend.
    allowed_domains: list[str] = Field(default_factory=list, max_length=20)

    # The "Powered by" footer. A field because Phase 6 sells the right to remove
    # it; the config endpoint forces it back on for plans that have not bought
    # that, so editing this to `false` on a free plan changes nothing served.
    show_branding: bool = True

    @field_validator("suggested_questions")
    @classmethod
    def _clean_questions(cls, value: list[str]) -> list[str]:
        """Drop blanks, trim, and bound each entry.

        A settings form that submits an empty fourth input should not produce an
        empty chip in the widget — the fix belongs here, once, rather than in
        every renderer.
        """
        return [q.strip()[:120] for q in value if q and q.strip()]

    @field_validator("allowed_domains")
    @classmethod
    def _normalize_domains(cls, value: list[str]) -> list[str]:
        """Reduce whatever the owner typed to a bare lowercase hostname.

        People paste `https://example.com/pricing?utm=x`, or `Example.COM:443`,
        or `www.example.com/`. Those all mean the same site, and a comparison
        against a raw `Origin` header would match none of them. So normalisation
        happens ONCE, at write time: the request path then compares two already
        canonical hostnames, which is both cheaper and much harder to get subtly
        wrong on a hot path.

        `*.example.com` survives as a wildcard; see `origin_allowed`.
        """
        cleaned: list[str] = []
        for raw in value:
            entry = (raw or "").strip().lower()
            if not entry:
                continue
            # urlsplit only populates .netloc when a scheme is present, so give
            # bare hostnames one. Without this, "example.com" parses entirely
            # into .path and the hostname comes back empty.
            if "//" not in entry:
                entry = f"//{entry}"
            host = urlsplit(entry).hostname or ""
            if host and host not in cleaned:
                cleaned.append(host)
        return cleaned


def parse_widget_settings(raw: dict | None) -> WidgetSettings:
    """Read a `widget_settings` column into a validated object.

    Never raises. A row containing something this model rejects — hand-edited in
    psql, or written by a future version and then rolled back — falls back to
    defaults rather than failing the request. The alternative is a 500 served to
    a stranger on a customer's website, caused by data only the customer can see
    and only we can fix. A bot that renders with default styling is a far better
    outcome than one that does not render at all.
    """
    try:
        return WidgetSettings.model_validate(raw or {})
    except ValueError:
        return WidgetSettings()


def origin_allowed(origin: str | None, allowed_domains: list[str]) -> bool:
    """Is this browser origin permitted to embed a bot with this allowlist?

    Three rules, in order:

    - An empty allowlist permits everything (see the field's comment).
    - A missing or unparseable `Origin` is permitted. It has to be: the header
      is absent from server-side calls, from curl, and it arrives as the literal
      string "null" from a sandboxed iframe or a `file://` page. Rejecting on
      absence would break the demo page and every integration test while
      stopping nobody — anything that can omit the header can equally forge it.
    - Otherwise the origin's hostname must EQUAL an entry, or end in `.entry`
      when the entry was written `*.entry`.

    Suffix matching is deliberately not the default. `host.endswith("acme.com")`
    also matches `notacme.com`, which is a domain an attacker can simply buy.

    What this buys, stated plainly: a key copied out of one customer's HTML
    cannot be used from a browser on a different website. That is the abuse that
    actually happens. It is not authentication, and the real limits on a stolen
    key remain the per-key rate limit and the org's monthly cap.
    """
    if not allowed_domains:
        return True

    host = urlsplit(origin or "").hostname
    if not host:
        return True

    host = host.lower()
    for entry in allowed_domains:
        if entry.startswith("*."):
            base = entry[2:]
            if host == base or host.endswith(f".{base}"):
                return True
        elif host == entry:
            return True
    return False
