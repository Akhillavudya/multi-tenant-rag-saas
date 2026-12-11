"""The public widget surface: one config endpoint and four static files.

Everything a stranger's browser touches lives here. There is no session, no
user, and no cookie — a widget request carries a bot key printed in the HTML of
a website we have never seen, and nothing else.

**Two routers, because two different things are being served.**

    assets_router   GET /widget/loader.js, /widget/frame.*    NO auth
    config_router   GET /widget/config                        X-Bot-Key

The split is not tidiness. `loader.js` is fetched by a `<script src=...>` tag,
and a script tag cannot send a header — there is no way to authenticate that
request, so pretending to would just mean the widget never loads. That is
acceptable because the file is identical for every tenant and contains no
secret: the key is supplied by the customer's own HTML.

`/widget/config`, by contrast, returns one specific bot's configuration, so it
authenticates like every other widget route and answers only for the bot its
key names.

**Why serve the assets from FastAPI rather than from the Next.js app.**

The widget has to reach this API anyway. Serving it from the frontend origin
would mean a second deploy target for two files, a version skew between the
loader and the API it calls, and one more origin in every customer's CSP. Here
the loader derives the API base from its own `src` URL (see loader.js), so the
snippet a customer pastes contains no hostname at all and cannot go stale.

**Why explicit routes instead of `StaticFiles`.**

Four files, and each needs something a mount does not give: a guaranteed
`Content-Type` (see the Windows note on `_ASSETS`), a deliberate cache policy,
and — for `frame.html` — the absence of a framing restriction. A mount would
also serve whatever else ended up in the directory, and this directory is
world-readable by definition.
"""

import logging
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse

from app.api.schemas import WidgetConfigOut
from app.core.widget import parse_widget_settings
from app.db.tables import PlanTier
from app.security.bot_key import BotContext, require_bot

logger = logging.getLogger(__name__)

# The asset directory, resolved from this file rather than from the working
# directory: uvicorn, Celery, pytest and Docker all start in different places,
# and a relative path would work in exactly one of them.
ASSET_DIR = Path(__file__).resolve().parent.parent / "widget"

# Media types are declared, never inferred. `mimetypes.guess_type` consults the
# Windows registry, where `.js` is frequently mapped to `text/plain` — which
# makes a browser refuse to execute the loader with an error that says nothing
# about the real cause. An explicit table is two lines and removes the entire
# class of problem.
_ASSETS: dict[str, str] = {
    "loader.js": "application/javascript; charset=utf-8",
    "frame.html": "text/html; charset=utf-8",
    "frame.css": "text/css; charset=utf-8",
    "frame.js": "application/javascript; charset=utf-8",
}

# Five minutes. Long enough that a busy customer's visitors are not refetching
# the loader on every page view, short enough that shipping a widget fix reaches
# real sites within the hour rather than whenever browsers happen to evict it.
# Immutable long-lived caching would need content-hashed filenames, and the
# snippet customers paste has to keep working forever — so the URL cannot carry
# a hash.
_ASSET_CACHE_CONTROL = "public, max-age=300"


# --------------------------------------------------------------------------
# Static assets — unauthenticated by necessity
# --------------------------------------------------------------------------

assets_router = APIRouter(prefix="/widget", tags=["widget"])


def _asset(name: str) -> FileResponse:
    """Serve one known asset by name.

    Takes a name from a fixed table, never from the URL path. A parameterised
    `/widget/{filename}` route would be a path-traversal surface on an
    unauthenticated endpoint, and `../../.env` is the first thing anyone tries.
    """
    path = ASSET_DIR / name
    if not path.is_file():  # pragma: no cover - packaging failure, not a request
        logger.error("widget asset missing", extra={"asset": name, "path": str(path)})
        raise HTTPException(status_code=500, detail="widget asset unavailable")

    return FileResponse(
        path,
        media_type=_ASSETS[name],
        headers={"Cache-Control": _ASSET_CACHE_CONTROL},
    )


@assets_router.get("/loader.js", include_in_schema=False)
def widget_loader() -> FileResponse:
    """The file a customer's `<script>` tag points at.

    `include_in_schema=False` on all four asset routes: OpenAPI describes a JSON
    API, and four file downloads in the generated client would be noise. This is
    presentation, not policy — the routes are public either way.
    """
    return _asset("loader.js")


@assets_router.get("/frame.html", include_in_schema=False)
def widget_frame() -> FileResponse:
    """The chat UI, loaded INSIDE the iframe the loader creates.

    Deliberately carries no `X-Frame-Options` and no `frame-ancestors`
    directive. Being embedded on other people's websites is the entire product;
    a blanket security-header middleware added later would break every customer
    silently, which is why `test_widget.py` asserts the header's absence.
    """
    return _asset("frame.html")


@assets_router.get("/frame.css", include_in_schema=False)
def widget_frame_css() -> FileResponse:
    return _asset("frame.css")


@assets_router.get("/frame.js", include_in_schema=False)
def widget_frame_js() -> FileResponse:
    return _asset("frame.js")


# --------------------------------------------------------------------------
# Config — authenticated by bot key
# --------------------------------------------------------------------------

config_router = APIRouter(
    prefix="/widget",
    tags=["widget"],
    # Router-level, like every other authenticated router here: a route added
    # below is authenticated whether or not its author remembered to ask. This
    # dependency also enforces the origin allowlist — see security/bot_key.py.
    dependencies=[Depends(require_bot)],
)


@config_router.get("/config", response_model=WidgetConfigOut)
def widget_config(context: Annotated[BotContext, Depends(require_bot)]) -> dict:
    """Everything the iframe needs before its first message.

    Takes no parameters. Not a chatbot id, not an org id, not a query string —
    the entire scope is the key, resolved server-side. A `?chatbot_id=` that was
    honoured here would let one public key read every bot's configuration in the
    system, and `test_widget.py` asserts that unknown parameters are inert.

    **Branding is decided here, not by the stored value.** `show_branding` is a
    plan entitlement: a free-tier org may set it to `false` in its settings and
    this endpoint will still return `true`, because the org row is the authority
    on what it has paid for. Same principle as every limit in Phase 3 — the
    client is told what to render, the server decides what it is entitled to.
    """
    settings = parse_widget_settings(context.chatbot.widget_settings)

    show_branding = settings.show_branding
    if context.organization.plan is PlanTier.FREE:
        show_branding = True

    return {
        "name": context.chatbot.name,
        "greeting": settings.greeting,
        "launcher_label": settings.launcher_label,
        "accent": settings.accent,
        "position": settings.position,
        "suggested_questions": settings.suggested_questions,
        "show_branding": show_branding,
    }
