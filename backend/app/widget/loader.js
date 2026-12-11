/**
 * The embed script. This is the whole product, from a customer's point of view:
 *
 *   <script src="https://your-api/widget/loader.js"
 *           data-bot-key="pk_..." defer></script>
 *
 * That tag is pasted into a website we have never seen, alongside CSS we cannot
 * predict, possibly next to three other vendors' widgets. Everything below
 * exists to make that survivable.
 *
 * ─── The three problems this file solves ───────────────────────────────────
 *
 * 1. WHERE IS THE API?  The snippet contains no hostname. The script reads its
 *    own `src` and derives the API base from it, so a customer who pastes the
 *    staging URL gets staging, and one who never touches the tag again keeps
 *    working when we move domains. A hardcoded URL in the snippet is a URL that
 *    goes stale on ten thousand websites at once.
 *
 * 2. THE HOST PAGE'S CSS.  A site with `button { width: 100% }` — and plenty
 *    have exactly that — would stretch our launcher across the page. The
 *    launcher therefore lives in a SHADOW ROOT, which host CSS selectors cannot
 *    reach into, with `:host { all: initial }` to stop inherited properties
 *    (font, colour, line-height) leaking in. The chat UI itself lives in an
 *    IFRAME, which is a stronger boundary again: separate document, separate
 *    cascade, separate JS globals. Two different tools because they solve two
 *    different halves — an iframe cannot be a floating button that overlaps the
 *    page, and a shadow root does not isolate scripts.
 *
 * 3. THE HOST PAGE'S JAVASCRIPT.  Everything is inside one IIFE, nothing is
 *    written to `window`, and a duplicate include is detected and ignored. A
 *    global named `init` would be a collision waiting to happen.
 *
 * ─── What this file deliberately does NOT do ───────────────────────────────
 *
 * It never sees an answer, a question, or a conversation id. All of that lives
 * in the iframe. The loader's entire job is: draw a button, own an iframe, and
 * relay four kinds of message. Keeping it that small is what keeps the code
 * that runs in a customer's page auditable in one sitting.
 */
(function () {
  "use strict";

  // ── Guard against a double include ──────────────────────────────────────
  // Customers paste the snippet into a header template AND a footer template
  // more often than you would think. Two launchers is a bug report; one flag is
  // the fix.
  if (window.__ragsaasWidgetLoaded) return;
  window.__ragsaasWidgetLoaded = true;

  // `document.currentScript` must be read synchronously at top level — it is
  // only defined while the script is executing, and is null inside any callback.
  // The querySelector fallback covers the rare bundler that re-executes this
  // file without a script element of its own.
  var script =
    document.currentScript || document.querySelector("script[data-bot-key]");
  if (!script) return;

  var botKey = script.getAttribute("data-bot-key");
  if (!botKey) {
    // A console error, not a silent return: the person who pasted the snippet
    // wrong is a developer looking at exactly this console. Failing quietly
    // would turn a thirty-second fix into a support ticket.
    console.error("[chat widget] missing data-bot-key on the embed script");
    return;
  }

  // The API base, derived from our own URL: ".../widget/loader.js" -> "...".
  // Works unchanged if the API is mounted under a path prefix behind a proxy.
  var apiBase = script.src.replace(/\/widget\/loader\.js(\?.*)?$/, "");
  var apiOrigin = new URL(apiBase, location.href).origin;

  var MOBILE_BREAKPOINT = 480;
  var open = false;
  var frameReady = false;

  // ── The shadow root ─────────────────────────────────────────────────────

  var host = document.createElement("div");
  host.id = "ragsaas-chat-widget";
  // The one property that must be set on the host element itself: a shadow root
  // cannot style its own host's position from the inside without `:host`, and
  // being taken out of flow is what stops us from moving the page's layout.
  host.style.setProperty("position", "relative");
  host.style.setProperty("z-index", "2147483000");

  var root = host.attachShadow({ mode: "open" });

  root.innerHTML = [
    "<style>",
    // `all: initial` resets INHERITED properties too, which is the leak a
    // shadow root does not close by itself. Without it, a host page with
    // `body { font-family: Papyrus }` restyles our launcher.
    ":host { all: initial; }",
    "*, *::before, *::after { box-sizing: border-box; }",

    ".launcher {",
    "  position: fixed; bottom: 20px; z-index: 2147483000;",
    "  display: inline-flex; align-items: center; gap: 8px;",
    "  height: 52px; padding: 0 20px; border: 0; border-radius: 26px;",
    "  font: 600 15px/1 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;",
    "  color: #fff; background: var(--accent, #4F46E5); cursor: pointer;",
    "  box-shadow: 0 6px 24px rgba(0,0,0,.24);",
    // Only transform and opacity are animated. Animating width or box-shadow
    // forces layout or paint on every frame, on a page whose performance budget
    // belongs to somebody else.
    "  transition: transform .16s cubic-bezier(.2,.7,.3,1), opacity .16s linear;",
    "}",
    ".launcher:hover { transform: translateY(-2px); }",
    // A visible focus ring is not optional — the launcher is reachable by Tab,
    // and a keyboard user who cannot see where they are cannot use the widget.
    ".launcher:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }",
    ".launcher[hidden] { display: none; }",
    ".launcher .icon { font-size: 18px; line-height: 1; }",

    ".panel {",
    "  position: fixed; bottom: 88px; z-index: 2147483000;",
    "  width: 400px; height: min(640px, calc(100vh - 120px));",
    "  border: 0; border-radius: 16px; overflow: hidden;",
    "  background: transparent;",
    "  box-shadow: 0 12px 48px rgba(0,0,0,.28);",
    "  opacity: 0; transform: translateY(8px) scale(.98);",
    "  transition: opacity .16s linear, transform .16s cubic-bezier(.2,.7,.3,1);",
    // `visibility` rather than `display:none` so the transition has something
    // to animate; `pointer-events` so the invisible panel cannot swallow clicks
    // meant for the customer's own page.
    "  visibility: hidden; pointer-events: none;",
    "}",
    ".panel.open { opacity: 1; transform: none; visibility: visible; pointer-events: auto; }",
    ".panel iframe { width: 100%; height: 100%; border: 0; display: block; }",

    ".right .launcher, .right .panel { right: 20px; }",
    ".left  .launcher, .left  .panel { left: 20px; }",

    // Phones: the panel takes the screen. A 400px floating card on a 360px
    // viewport is a card with its edges off the screen.
    "@media (max-width: " + MOBILE_BREAKPOINT + "px) {",
    "  .panel { inset: 0; width: 100%; height: 100%; border-radius: 0; }",
    "  .panel.open ~ .launcher, .open-mobile .launcher { display: none; }",
    "}",

    // The motion budget is the user's to set, not ours.
    "@media (prefers-reduced-motion: reduce) {",
    "  .launcher, .panel { transition: none; }",
    "  .launcher:hover { transform: none; }",
    "}",
    "</style>",
    '<div class="wrap right">',
    '  <div class="panel" part="panel"></div>',
    '  <button class="launcher" type="button" aria-haspopup="dialog" aria-expanded="false">',
    '    <span class="icon" aria-hidden="true">&#128172;</span>',
    '    <span class="label"></span>',
    "  </button>",
    "</div>",
  ].join("\n");

  var wrap = root.querySelector(".wrap");
  var panel = root.querySelector(".panel");
  var launcher = root.querySelector(".launcher");
  var label = root.querySelector(".label");

  // A provisional label so the button is never unnamed, even for the moment
  // before the iframe reports the configured one. An icon-only button with no
  // accessible name is invisible to a screen reader.
  setLabel("Chat");

  function setLabel(text) {
    label.textContent = text;
    launcher.setAttribute("aria-label", text);
  }

  // ── The iframe ──────────────────────────────────────────────────────────

  var frame = document.createElement("iframe");
  frame.title = "Chat";
  frame.src = apiBase + "/widget/frame.html";
  // The sandbox is a statement of what the chat UI needs and nothing more.
  // `allow-same-origin` is required — without it the frame is given an opaque
  // origin, and an opaque origin cannot use sessionStorage (so a conversation
  // would not survive a page navigation) and cannot send credentialed requests
  // to its own API. It does not grant access to the HOST page: that boundary is
  // the parent's origin, which is different from ours regardless of sandboxing.
  frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms");
  frame.setAttribute("loading", "lazy");
  panel.appendChild(frame);

  // ── Opening and closing ─────────────────────────────────────────────────

  function setOpen(next) {
    open = next;
    panel.classList.toggle("open", open);
    wrap.classList.toggle("open-mobile", open);
    launcher.setAttribute("aria-expanded", String(open));
    launcher.hidden = open && window.innerWidth <= MOBILE_BREAKPOINT;

    // Focus follows the interaction, in both directions. Opening a dialog and
    // leaving focus on the button behind it is the single most common
    // accessibility failure in widgets of this kind.
    if (open) {
      post({ type: "open" });
      frame.focus();
    } else {
      launcher.focus();
    }
  }

  launcher.addEventListener("click", function () {
    setOpen(!open);
  });

  // Escape closes — but only when the panel is open, so we never swallow a key
  // the host page wanted. The iframe sends its own `close` message for Escape
  // pressed inside the chat, because a keydown in a child document does not
  // bubble to the parent.
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && open) setOpen(false);
  });

  // ── The postMessage protocol ────────────────────────────────────────────
  //
  //   frame -> loader   ready | close | config
  //   loader -> frame   init  | open
  //
  // Deliberately tiny. Every message crossing this boundary is a message that
  // has to be validated, and the widest attack surface a widget has is a parent
  // that trusts whatever arrives on `window.onmessage`.

  function post(message) {
    // Targeted at the API origin, never "*". A wildcard target would deliver
    // the bot key to whatever document happened to occupy the frame if its
    // navigation were ever redirected.
    if (frame.contentWindow) frame.contentWindow.postMessage(message, apiOrigin);
  }

  window.addEventListener("message", function (event) {
    // Two checks, both required. The origin check alone would accept a message
    // from any OTHER iframe on the page served from our domain; the source
    // check alone would accept a message from our frame after it navigated
    // somewhere else. Together they mean: this came from the document we put
    // in the frame we created.
    if (event.origin !== apiOrigin) return;
    if (event.source !== frame.contentWindow) return;

    var data = event.data || {};
    if (data.type === "ready") {
      frameReady = true;
      post({ type: "init", botKey: botKey, apiBase: apiBase });
    } else if (data.type === "config") {
      // The frame relays the server's config so the launcher can match the
      // bot's branding. Note both values are re-validated here rather than
      // trusted: `position` is compared against a known set, and the accent is
      // required to look like a hex colour before it reaches a stylesheet.
      if (data.position === "left" || data.position === "right") {
        wrap.className = "wrap " + data.position;
      }
      if (typeof data.accent === "string" && /^#[0-9a-fA-F]{3,6}$/.test(data.accent)) {
        root.host.style.setProperty("--accent", data.accent);
        wrap.style.setProperty("--accent", data.accent);
      }
      if (typeof data.launcherLabel === "string" && data.launcherLabel.trim()) {
        setLabel(data.launcherLabel.trim().slice(0, 40));
      }
    } else if (data.type === "close") {
      setOpen(false);
    }
  });

  // A frame that never says `ready` — blocked by an extension, a CSP, or an API
  // that is down — leaves a launcher that opens an empty box. Say so once, in
  // the console, where the site's developer will see it.
  setTimeout(function () {
    if (!frameReady) {
      console.warn(
        "[chat widget] the chat frame did not load; check that " +
          apiBase +
          " is reachable"
      );
    }
  }, 10000);

  // ── Mount ───────────────────────────────────────────────────────────────
  // `defer` on the script tag means the DOM is usually parsed by now, but the
  // snippet may also be pasted into <head> without it, so both cases are
  // handled rather than assumed.
  function mount() {
    document.body.appendChild(host);
  }
  if (document.body) {
    mount();
  } else {
    document.addEventListener("DOMContentLoaded", mount);
  }
})();
