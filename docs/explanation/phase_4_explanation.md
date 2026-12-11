# Phase 4 — Dashboard, tokens, shell

Per-file build depth for Phase 4 of PLAN.md. Concepts live in LEARNING.md; this
doc is about *these files*, in the order they were built.

Phase 4's job: turn the Phase 3 API into **something a non-technical person can
sign up for, point at a PDF, and talk to — without anyone explaining it** — and
make it look like a tool people pay for.

**PLAN §6 / PHASE4 §5 "done when":**

| Criterion | Sub-phase | Where it is proved |
|---|---|---|
| Log in, see the empty shell in both themes, Cmd+K opens | 4.0 | **partial** — shell, themes, palette and redirects verified; the real login round-trip is blocked until a Clerk instance exists. See "Sub-phase 4.0 — verification". |
| Create a bot, see it appear optimistically | 4.1 | built — see "Sub-phases 4.1–4.3 — verification" |
| Drop a PDF, watch processing→ready without refresh | 4.2 | built — see "Sub-phases 4.1–4.3 — verification" |
| Ask a question, watch a grounded cited answer stream | 4.3 | built — see "Sub-phases 4.1–4.3 — verification" |
| A non-technical person completes all of the above unaided | 4.7 | (pending) |

**Build order and why.** Tokens before anything visual (PHASE4 §3: "this *is*
the luxury"), because every component downstream reads them and retrofitting a
colour system into shipped components means touching every file. Then the app
shell, because every page slots into it. Then the API client, because every page
needs it. Only then pages, in the order that reaches the PLAN §6 done-when
earliest: bots → sources → playground.

**Stack decisions taken at the start of the phase.**

| Decision | Chosen | Why |
|---|---|---|
| Framework | Next.js **16.2.11** (App Router) | PLAN said 14; 14 predates the v15/v16 releases. Same App Router, Clerk 7.6.1 declares `next: ^16.1.0-0` support. Pinning to an older major buys nothing. |
| Tailwind | **v4** | CSS-first `@theme`. In v3 the tokens would live in `tokens.css` *and* `tailwind.config.ts` — two files to keep in sync, which is how design systems rot. |
| Components | **shadcn/ui** on Base UI primitives, `nova` style | Source-in-repo, so tokens flow straight in. Base UI is shadcn's current default primitive layer. |
| Accent | Violet **#7C6BF0** | PHASE4 §1 left it open between Linear-violet and portfolio-pine. Violet chosen: pine collides with `--success` green, which would make "healthy" and "brand" the same signal. |
| Icons | **Lucide at `strokeWidth={1.5}`** | Deviation from PHASE4 §4, which asked for Phosphor/Radix and warned off "thick Lucide". The real objection is Lucide's *default* 2px stroke; at 1.5 it reads like Phosphor Regular. Keeping one set avoids shipping two icon fonts and avoids fighting shadcn internals, which import Lucide. |

---

## 1. `frontend/app/globals.css`

**Purpose** — The design system. Every colour, radius, type size, and easing in
the dashboard resolves to a variable declared here. Without it, each component
invents its own shade and the result is what PHASE4 §3 calls "a grey app" — the
single most common reason a dashboard looks cheap.

**Analogy** — A restaurant's one spice pantry. Every cook takes from it; nobody
keeps a private jar under their station. Change the pantry once and every dish on
the menu changes together.

### New concept: Tailwind v4 `@theme`

A CSS block whose custom properties *generate utility classes*. Declaring
`--color-surface` makes `bg-surface`, `text-surface`, and `border-surface` exist.
The consequence that matters: the token file **is** the Tailwind config. There is
no `tailwind.config.ts` in this project, so the two cannot drift apart.

`@theme inline` is the variant used here. The difference:

| | plain `@theme` | `@theme inline` |
|---|---|---|
| Emits `--ease-swift` as a CSS variable | yes | **no** |
| `ease-swift` utility works | yes | yes |
| Utility body | `var(--ease-swift)` | the literal value |

So `rounded-lg` compiles to `border-radius:12px` (literal), while `bg-surface`
compiles to `background-color:var(--card)` — because its *value* is itself a
`var()`. That indirection is exactly what makes theme switching work: the
utility is generated once at build time, but which colour it resolves to is
decided at runtime by whichever `:root`/`.light` block is active.

### Main pieces

| Piece | What it does | When it runs |
|---|---|---|
| `@custom-variant dark` | Defines what `dark:` means — matches `.dark` **or** `[data-theme="dark"]` | Build time |
| `@theme inline` | Generates every utility class from tokens | Build time |
| `:root, .dark, [data-theme="dark"]` | The dark palette — the designed default | Runtime, always |
| `.light, [data-theme="light"]` | The light palette — an equal-quality opt-out | Runtime, when toggled |
| `@layer base` | Global resets: focus ring, scrollbars, mono tabular figures | Runtime, always |
| `@utility tabular` | Fixed-width digits for any number the user reads | Build time |
| `prefers-reduced-motion` block | Kills all animation globally when the OS asks | Runtime |

### The naming collision you must know

shadcn already owns the word **accent**, and it does *not* mean brand colour —
in shadcn, `--accent` is the subtle grey hover surface. shadcn's brand slot is
`--primary`.

So the mapping is:

```
PHASE4 §3 name          →  slot it actually lives in    →  class you write
--accent  (violet)      →  --primary                    →  bg-primary
--accent-hover          →  --primary-hover              →  bg-accent-hover
--accent-subtle         →  --primary-subtle             →  bg-accent-subtle
--bg-surface            →  --card                       →  bg-surface
--bg-elevated           →  --elevated                   →  bg-elevated
--bg-overlay            →  --popover                    →  bg-overlay
```

Aliases for the plan-facing names are declared too, so both vocabularies work.
Fighting shadcn's naming would have meant patching every component it generates.

### The four surface steps — why not shadows

```
--background  #0E1015   page
--card        #16181F   cards, sidebar, panels
--elevated    #1E212B   nested cards, hover/active
--popover     #262A36   modals, command palette, dropdowns
```

The rule is that a modal sits on a *lighter* surface than the panel behind it,
which sits lighter than the page. Hierarchy comes from lightness, not from 1px
borders and not from drop shadows. A drop shadow needs light to cast it; on a
near-black page there is no light, so shadows read as grey smudges. Lightness
steps are the dark-mode equivalent of elevation.

`#0E1015` rather than `#000000` is deliberate: pure black is a floor. Nothing can
sit *below* it, so the deepest layer of the hierarchy has nowhere to go.

### Design decisions

- **Dark lives on `:root`, light is the opt-out class.** The other way round
  (light on `:root`, `.dark` applied by JS) produces a white flash on every cold
  load, because the first paint happens before the theme script runs. Putting the
  default on `:root` means the very first frame is already correct.
- **Both `.dark` and `[data-theme]` are matched.** PHASE4 §3 specifies
  `data-theme`; every shadcn component keys off `.dark`. Rather than pick a
  loser, the custom variant matches either, and `next-themes` will be told to
  write both attributes.
- **The type ramp overrides Tailwind's defaults, it doesn't extend them.**
  `text-sm` is 13px here, not Tailwind's 14px, and `text-base` is 14px, not 16px.
  This is a dense tool; 16px body text is a marketing-page size. Overriding the
  existing names rather than adding `text-ui-sm` means shadcn's own components
  (which all use `text-sm`) inherit the density for free.
- **Radii are literal, not shadcn's `calc()` ladder.** shadcn derives every step
  from one `--radius` by multiplication. PHASE4 §3 specifies exact steps
  (8 buttons / 12 cards / 16 modals) because the Double-Bezel technique needs a
  precise outer-16 / inner-12 pair; a multiplier cannot guarantee that.
- **Light mode's violet is darker (`#5B48D6`).** `#7C6BF0` on white is roughly
  3:1 contrast — it fails WCAG AA for text. The same token name holding a
  different value per theme is precisely why tokens exist.
- **Status colours keep real saturation in dark.** The classic dark-theme
  failure is muting semantic colours until "failed" and "ready" look alike. Each
  gets a solid, a foreground, and a `-subtle` (~14% alpha) for chip backgrounds.
- **`prefers-reduced-motion` is handled once, globally.** Guarding each animation
  individually means the one you forget is the one that ships.
- **Scrollbars are styled.** A default Windows scrollbar inside a dark panel is
  the loudest "unfinished" signal a dashboard can emit.
- **`scrollbar-gutter: stable`** reserves the scrollbar's width always, so
  content doesn't shift 1px sideways when a list grows past the fold.

### Common gotchas

- **`@theme inline` values are not queryable at runtime.** `var(--radius-lg)`
  resolves to nothing in hand-written CSS, because it was inlined. Use the
  utility (`rounded-lg`), or move the token out of the `inline` block.
- **Tailwind is JIT.** A token generates no CSS until some file uses its class.
  Grepping the built stylesheet for `bg-surface` before any component uses it
  finds nothing — that is correct behaviour, not a broken token.
- **`--primary-foreground` is near-black, not white.** Violet at this lightness
  takes dark text. Writing `text-white` on a primary button fails contrast.
- **Adding a colour to a component means adding a token.** If the colour you want
  isn't here, the system is missing it. Inlining a hex is the failure mode this
  whole file exists to prevent.

### Verified, not assumed

`npm run build` compiles clean, and a smoke-test component confirmed all twelve
representative utilities emit correctly:

```
.bg-surface{background-color:var(--card)}
.bg-elevated{background-color:var(--elevated)}
.text-text-tertiary{color:var(--text-tertiary)}
.ease-swift{transition-timing-function:cubic-bezier(.32,.72,0,1)}
.rounded-lg{border-radius:12px}
.tabular{font-variant-numeric:tabular-nums;font-feature-settings:"tnum"}
```

Both palettes are present in the output (`--primary:#7c6bf0` and
`--primary:#5b48d6`), which is what proves the runtime switch will work.

### Interview questions

**Q: Why does dark mode use lightness steps instead of box-shadows for
elevation?**
A shadow is occluded light. On a near-black background there is no light source
to occlude, so a shadow renders as a low-contrast grey smear and reads as blur
rather than depth. Material Design's own dark guidance replaces shadow elevation
with surface-lightness elevation for this reason: the higher a surface sits, the
more "light" it catches, so it gets lighter. It also performs better — a
lightness change is a paint, a large blurred shadow is an expensive composite.

**Q: The same token name holds different values in light and dark. Why is that
better than two token sets, `--accent-light` and `--accent-dark`?**
Because it moves the decision from the component to the system. With one name,
a component says `bg-primary` and stays theme-agnostic forever; adding a third
theme touches only this file. With two names, every component needs a conditional
(`dark:bg-accent-dark`), the conditional is easy to forget, and a third theme
means editing every component. It is the same argument as dependency injection:
name the *role*, not the *instance*.

---

## 2. `frontend/.env.local.example`

**Purpose** — Names every environment variable the dashboard needs, carrying no
values. Without it the next person to clone this repo gets a blank screen and
no way to discover which keys are missing.

**Analogy** — The empty labelled slots in a cutlery drawer. It tells you a fish
knife belongs here without leaving a knife lying around.

### New concept: the `NEXT_PUBLIC_` prefix

Next.js inlines every variable whose name starts with `NEXT_PUBLIC_` into the
JavaScript bundle sent to the browser. Everything else stays server-side,
readable only in Server Components, Route Handlers and `proxy.ts`.

That prefix is the entire security boundary, and it is a *substitution at build
time*, not a runtime lookup. Consequences worth internalising:

- Adding the prefix to a secret does not "make it available to the app". It
  publishes it to every visitor, permanently, in a file they can view-source.
- Changing a `NEXT_PUBLIC_` value requires a **rebuild**, not a restart. The
  old value is already baked into the shipped chunks.

| Variable | Prefixed? | Why |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | yes | `pk_test_…` identifies the Clerk instance; the sign-in widget cannot render without it |
| `CLERK_SECRET_KEY` | **no** | `sk_test_…` grants full admin of the Clerk instance — read every user, mint sessions, delete orgs |
| `NEXT_PUBLIC_API_URL` | yes | The browser calls FastAPI directly, so the URL must exist in the bundle |

### Design decisions

- **`NEXT_PUBLIC_API_URL` is a location, not a permission.** Pointing it at a
  production URL from a laptop grants nothing: the API authenticates every
  request itself and resolves `org_id` from the verified token.
- **Sign-in/sign-up URLs are env vars, not hardcoded.** The routes can move
  without editing `proxy.ts` and every `<SignInButton>`.
- **`frontend/.gitignore` needed a negation.** Its `.env*` rule matched the
  template too. `!.env.local.example` un-ignores it — verified with
  `git status --untracked-files=all`, which lists the template and not
  `.env.local`.

### Common gotchas

- A variable read as `process.env[name]` with a computed key is **not**
  substituted. The transform is textual; it only sees literal
  `process.env.NEXT_PUBLIC_FOO`.
- The root `.env` is the backend's and is *not* read by Next. The `CLERK_*`
  values in both files must come from the same Clerk instance, or the dashboard
  mints tokens the API rejects.

### Interview questions

**Q: How does a Next.js app keep a secret out of the browser bundle?**
By name. Variables are only inlined into client code if they begin with
`NEXT_PUBLIC_`; everything else is available exclusively in server contexts.
It is enforced at build time by a compiler transform, which is why the
protection is total rather than conventional — an unprefixed variable is
literally absent from the client chunks, not merely undocumented.

---

## 3. `frontend/components/theme-provider.tsx`

**Purpose** — Wraps `next-themes` so nothing else imports it directly, and pins
the one setting that matters: writing both `class` and `data-theme`.

**Analogy** — A bilingual sign at a border. The plan speaks `data-theme`,
shadcn speaks `.dark`; this posts the announcement in both languages.

### New concept: `next-themes`

A small library that persists the theme to `localStorage`, reads the OS
preference via `prefers-color-scheme`, and injects a **blocking `<script>`**
into `<head>` that stamps the attribute onto `<html>` *before the first paint*.

That script is the whole product. The naive implementation —
`useEffect(() => setTheme(stored))` — runs after hydration, which is after the
first paint, so every cold load flashes the wrong theme for one frame.

### Main pieces

| Piece | What it does | When it runs |
|---|---|---|
| `attribute={["class", "data-theme"]}` | Writes both selectors onto `<html>` | On mount and on every change |
| `defaultTheme="dark"` | The designed default when nothing is stored | First visit |
| `enableSystem` | Follows the OS until the user chooses explicitly | Continuously, until an explicit choice |
| `disableTransitionOnChange` | Suppresses colour transitions during the flip only | On toggle |

### Design decisions

- **It is a wrapper, not a direct import.** `app/layout.tsx` is a Server
  Component and cannot render a context provider that uses `localStorage`. This
  file carries the `"use client"` boundary so the layout stays server-side.
- **`disableTransitionOnChange` is on.** Without it, every element carrying a
  `transition` animates its colour independently and the switch reads as a slow
  smear rather than a cut.

### Common gotchas

- `theme` is `"system"` when following the OS; the resolved value is
  `resolvedTheme`. Comparing `theme === "dark"` silently fails for every user
  who never touched the toggle.
- Both `theme` and `resolvedTheme` are `undefined` on the server render.

### Interview questions

**Q: Why does a theme switcher need a blocking inline script rather than an
effect?**
Because the browser paints before React hydrates. An effect runs after the
first paint, so the user sees the default theme for a frame and then a flash to
the stored one. A synchronous script in `<head>` executes before the body is
painted, so the very first frame is already correct. The cost is a few hundred
bytes of render-blocking JavaScript, which is the standard trade for
eliminating a visible flash.

---

## 4. `frontend/app/layout.tsx`

**Purpose** — The single HTML document every page renders inside. Mounts the
fonts, auth context, theme context, tooltip provider and toaster.

**Analogy** — A building's foundation and mains. Flats choose their own
furniture; water, power and the front door are wired once.

### New concept: `next/font`

Downloads Geist and Geist Mono **at build time**, self-hosts the woff2 files
alongside our own assets, and publishes each as a CSS custom property.

Two problems solved at once:

1. **No third-party request on the critical path.** A `<link>` to
   `fonts.googleapis.com` is a render-blocking DNS + TLS + fetch to a domain we
   do not control.
2. **No layout shift.** `display: swap` plus a self-hosted file means the
   fallback is replaced quickly and predictably.

The `variable` option is what connects it to the design system: it emits
`--font-sans`, which `globals.css`'s `@theme` block already consumes.

### Main pieces

| Piece | What it does | When it runs |
|---|---|---|
| `Geist` / `Geist_Mono` | Self-host the fonts, publish CSS variables | Build |
| `metadata.title.template` | Appends " · RAG SaaS" to every page's own title | Every render |
| `viewport.colorScheme` | Tells the browser to render native UI dark-first | Every render |
| `ClerkProvider appearance={{ theme: shadcn }}` | Styles Clerk's own widgets from our tokens | Every render |
| `ThemeProvider` → `TooltipProvider` → `Toaster` | Context every page depends on | Client, on mount |

### Design decisions

- **`suppressHydrationWarning` on `<html>`, and only there.** next-themes
  mutates that element before React hydrates, so the DOM legitimately differs
  from the server HTML. The attribute suppresses the warning for that element's
  attributes only — real mismatches deeper in the tree still surface.
- **Clerk is themed by `@clerk/themes`' prebuilt `shadcn` appearance.** Every
  variable in it is a `var(--card)` / `var(--primary)` reference, so Clerk's
  widgets re-resolve when the theme flips. The alternative — `baseTheme: dark`
  — is a second palette to keep in sync with ours, and would have needed a
  client wrapper to swap on toggle.
- **`viewport.colorScheme` is set.** Without it a dark page still gets a white
  scrollbar track and a white flash between navigations, because native browser
  UI does not read our CSS.
- **Tooltip and toast providers live in the ROOT layout, not the dashboard
  layout.** A toast fired from the sign-in page would otherwise have nowhere to
  render.

### Common gotchas

- `TooltipProvider` shares one open/close timer across all tooltips: after the
  first opens, moving to a neighbour opens instantly. That shared timer is the
  reason it must be a provider rather than per-tooltip state.
- A JSX `{/* comment */}` cannot sit as a sibling of the root element inside
  `return ( … )` — two adjacent expressions is a parse error. Hit during this
  build; fixed by using a `//` comment above the element.

### Interview questions

**Q: What does `suppressHydrationWarning` actually suppress, and why is it not
a code smell here?**
It tells React to skip attribute/text comparison for that one element during
hydration. It is normally a smell because a mismatch usually means the server
and client disagree about *data*. Here the mismatch is intentional and external:
a script deliberately mutated `<html>` between the server render and hydration,
precisely so the first paint would be correct. Scoping it to `<html>` keeps
every other mismatch loud.

---

## 5. `frontend/proxy.ts`

**Purpose** — Runs on every request and hydrates the Clerk session onto it, so
`auth()` works in Server Components.

**Analogy** — The doorman who checks your pass at the lobby, then hands you to
the floor receptionist who decides which rooms you may enter.

### New concept: Next.js Middleware, renamed `proxy.ts`

Next 16 renamed the `middleware.ts` convention to `proxy.ts` and logs a
deprecation warning for the old name (`next/dist/lib/constants.js` defines
both). Clerk 7.6.1 recognises either — its `suggestMiddlewareLocation` helper
checks `["middleware", "proxy"]` when `isNext16OrHigher`. Verified by reading
both packages rather than assuming.

### The refactor that happened mid-build, and why it matters

The first version used `createRouteMatcher` to list public routes and called
`auth.protect()` on everything else. The dev server immediately printed:

> `createRouteMatcher` is deprecated… Middleware-based auth checks rely on path
> matching, which can diverge from how Next.js routes requests and leave
> protected resources reachable.

That is a real argument, not a style preference. Middleware matches a **URL
string**; Next does not always route by URL string. Rewrites, parallel routes,
intercepting routes and route groups all mean the component that reads the data
can be reached by a path the matcher never anticipated. The check then guards a
*spelling* of the URL rather than the *resource* — and a resource reachable by
two paths is protected on only one of them.

So the gate moved to `app/(dashboard)/layout.tsx`, which is on the render path
of every dashboard page regardless of how the request was routed.
`clerkMiddleware()` still runs, because `auth()` needs the session it attaches.

### Design decisions

- **The matcher excludes static assets.** Running auth on every `.woff2` and
  `.png` is pure latency on the critical path for zero benefit.
- **This is defence in depth, not the defence.** FastAPI independently verifies
  the Clerk JWT and resolves `org_id` from it on every call (Phase 2's
  `require_org`). Bypassing everything in the browser reveals an empty shell.

### Common gotchas

- The matcher is a build-time constant. It cannot read env vars or call
  functions.
- `auth()` throws if `clerkMiddleware()` did not run for that request — which
  is exactly what a too-narrow matcher causes.

### Verified, not assumed

With the dev server running and no session:

```
GET /           -> 200
GET /dashboard  -> 307  /sign-in?redirect_url=…%2Fdashboard
GET /sign-in    -> 200
GET /select-org -> 307  /sign-in?redirect_url=…%2Fselect-org
```

and the deprecation warning no longer appears in the log.

### Interview questions

**Q: Why is middleware a weak place to enforce authorization in Next.js?**
Because it authorizes a URL, not a resource. Middleware sees the incoming path
before Next's router has decided which component tree will actually render it,
and rewrites, route groups, parallel and intercepting routes can all produce a
render the path did not predict. Anything reachable by a second path is then
unprotected. Placing the check in the layout or page that reads the data means
the check is on the same code path as the access it guards — the property that
actually makes it sound. Middleware remains the right place for cheap,
non-authoritative work: session hydration, locale detection, redirects.

---

## 6. `frontend/lib/api-types.ts`

**Purpose** — A TypeScript mirror of `backend/app/api/schemas.py`. Without it
every component invents its own guess at the shape of a chatbot, and a renamed
field becomes a runtime `undefined` instead of a compile error.

**Analogy** — The two halves of a torn banknote. Neither is worth anything
alone; matching them is what proves the deal is the one agreed.

### New concept: discriminated unions

A union of object types that each carry a distinct **literal** tag. TypeScript
narrows the union from a `switch` on that tag:

```ts
type ChatStreamEvent =
    | { event: "meta";  data: SseMeta }
    | { event: "token"; data: SseToken }
    | { event: "done";  data: SseDone }
    | { event: "error"; data: SseError };
```

Inside `case "done":`, `data` **is** `SseDone` and `data.citations` type-checks;
in `case "token":` it does not exist. The protocol becomes something the
compiler enforces rather than something a comment describes.

### Design decisions

- **String literal unions, not TS `enum`.** A TS `enum` compiles to a runtime
  object and its members are not assignable from plain strings, so
  `status === "ready"` stops type-checking and every comparison needs an import.
  These are Python `StrEnum`s on the wire — plain strings — so literal unions
  round-trip exactly and still give exhaustiveness checking.
- **Hand-written, not generated.** A real tradeoff, taken deliberately:
  generated output for FastAPI enums and `X | None` is verbose and unreadable,
  and this file doubles as documentation while the API moves. Swapping to
  `openapi-typescript` later replaces this file and nothing else — consumers
  import the names, not the file's origin.
- **No request type has `org_id`.** The backend forbids it (`extra="forbid"` →
  422). Adding it here would be step one of building a bug the server already
  refuses to have.

### The replay trap

When the server recognises a repeated `client_message_id`, it replays the
stored answer. Those frames carry `replayed: true` and **omit** `chatbot_id`,
`usage`, `refused`, `provider` and `ttft_ms`. Every one of those is therefore
optional in `SseMeta`/`SseDone`. Marking them required type-checks perfectly and
crashes on exactly the retry path that exists to make failures graceful.

### The three shapes of 429

FastAPI wraps raised details as `{"detail": …}`, so the union describes the
inner value. They mean different things to the user:

| `error` | Extra fields | What the user should do |
|---|---|---|
| `rate_limited` | — | Wait a moment and retry |
| `plan_limit_reached` | `usage` | Monthly messages exhausted — wait for reset or upgrade |
| `plan_limit_reached` | `resource`, `used`, `limit`, `resets_at?` | Delete a bot/document, or upgrade |

`isPlanLimitDetail()` and `isRateLimitedDetail()` are **type predicates**
(`x is T`): a runtime check whose return type teaches the compiler what was
proved.

### Interview questions

**Q: Why model wire enums as string literal unions instead of TypeScript
`enum`?**
Three reasons. A TS `enum` emits a runtime object, so it costs bundle size for
something that is only a compile-time concern. Its members are nominally typed,
so a plain string from `JSON.parse` is not assignable to it without a cast —
which defeats the purpose at exactly the boundary that matters. And it needs an
import at every comparison site. A literal union is erased entirely, is
structurally compatible with parsed JSON, and still gives exhaustiveness
checking in a `switch`.

---

## 7. `frontend/lib/api.ts`

**Purpose** — The only module that speaks HTTP to the backend. Attaches the
Clerk token, parses errors into a typed exception, and streams SSE.

**Analogy** — A hotel switchboard. Guests do not dial outside lines themselves;
they ask the operator, who knows the codes and handles the failures.

### New concept: a typed error class

`ApiError extends Error` carrying `status`, the parsed `detail`, and the
server's `X-Request-ID`. Callers branch on *why* a request failed instead of
regex-matching a message string.

Subclassing `Error` rather than returning `{ ok, error }` keeps the happy path
free of unwrapping — `const bots = await api.listChatbots()` reads as the value
it is. The cost is that callers must remember to catch, which React error
boundaries and TanStack Query both do by default.

### Main pieces

| Piece | What it does | When it runs |
|---|---|---|
| `request<T>()` | The single funnel: token, URL, errors, 204 handling | Every non-streaming call |
| `readErrorDetail()` | Unwraps FastAPI's `{"detail": …}`; survives non-JSON | On any non-2xx |
| `streamChat()` | Async generator yielding typed SSE frames | Playground (4.3) |
| `parseFrame()` | Turns one raw SSE frame into a typed event | Per frame |
| `createApiClient()` | Binds a token getter, returns the typed surface | Once per hook call |
| `ApiError` / `ApiAbortError` | Typed failures | On failure / cancellation |

### Design decisions

- **A factory, not a module singleton.** The token getter comes from a React
  hook and differs per request on the server. A singleton needs mutable global
  state, which on the server is shared between concurrent users' requests —
  the classic way one tenant ends up holding another tenant's token.
- **A missing token fails locally, before the request.** "Your session expired,
  sign in again" is actionable; a bare 401 from the network is not.
- **`credentials: "omit"`.** The API authenticates by header and sets
  `allow_credentials=False`; sending cookies would be rejected by the browser's
  own preflight.
- **No `Content-Type` on multipart uploads.** The browser must generate it
  itself, because a multipart body is only parseable with the random
  `boundary=` parameter fetch appends. Hardcoding `multipart/form-data`
  produces a request the server cannot decode.
- **`AbortError` becomes `ApiAbortError`.** A cancellation the user caused must
  never render as "request failed".
- **`reader.releaseLock()` in a `finally`.** Without it the socket stays open
  until GC when the user hits Stop, and the server keeps generating tokens
  nobody will read — which still costs money.

### Why `fetch` + `ReadableStream` instead of `EventSource`

Two disqualifications, either one sufficient:

1. `EventSource` can only issue **GET**. The question goes in a POST body.
2. `EventSource` cannot set an `Authorization` header. The only workaround is
   the token in a query string, where it lands in every access log and proxy
   cache.

### The two SSE traps this handles

1. **An SSE `error` frame arrives with HTTP 200.** The stream had already
   started, so the status line was long gone. `response.ok` proves nothing
   about whether the answer succeeded — only the `done` frame does.
2. **A network chunk is not a frame.** TCP splits wherever it likes: one frame
   can arrive in three pieces, or three frames in one piece. The buffer splits
   on the `\n\n` delimiter and keeps the remainder for the next read.

### Common gotchas

- `.json()` on a 204 throws. Every `DELETE` here returns 204.
- Re-uploading an identical file returns the **existing** document, still with
  HTTP 201, because the server deduplicates on content hash. The UI must key on
  the returned id, not assume a new row.
- `/api/bots/usage` is declared before `/api/bots/{id}` on the server, so
  "usage" is not swallowed as a chatbot id. The client path must match exactly.

### Interview questions

**Q: You are streaming an LLM response over SSE. Why is `response.ok` not
enough to know the request succeeded?**
Because the HTTP status is committed when the first byte of the response is
written, and a streaming endpoint writes that byte before it knows whether
generation will succeed. A provider timeout at token 400 cannot retroactively
change a 200 into a 502. The protocol therefore carries its own terminal
signal — a `done` frame for success, an `error` frame for failure — and the
client must treat the absence of `done` as failure even on a 200. The corollary
is that pre-stream failures (auth, quota) *are* real HTTP statuses, so both
paths need handling.

**Q: Why must you not set `Content-Type` when POSTing a `FormData`?**
Because a multipart body is self-delimiting via a randomly generated `boundary`
token that must appear in the header. `fetch` generates the boundary and the
matching header together. Setting the header yourself sends a boundary
declaration that does not match the body, and the server's parser finds no
parts — usually surfacing as a confusing 422 about a missing field.

---

## 8. `frontend/hooks/use-api.ts`

**Purpose** — Binds Clerk's live token getter to the API client and memoises it.

**Analogy** — A door key cut once and hung by the door, rather than calling a
locksmith each time you leave.

### New concept: `useMemo` for identity, not speed

The point is not avoiding cheap work. It is keeping the **same object
reference** across renders. Without it, every render produces a new client
object, and any `useEffect(…, [api])` downstream re-fires on every render — an
infinite fetch loop that presents as a networking bug.

### Design decisions

- **A hook, not `export const api = createApiClient(…)`.** The token is
  short-lived and Clerk refreshes it silently. The client must call `getToken`
  *at request time*, not capture a string at import time and serve a stale
  token for the life of the tab.
- **Client-side only.** Server Components use `auth()` from
  `@clerk/nextjs/server` and build their own client.

### Interview questions

**Q: What breaks if you drop the `useMemo` here?**
Object identity. `createApiClient` returns a fresh object every call, so any
effect or memo depending on it sees a changed dependency on every render. An
effect that fetches then sets state re-runs, the state change re-renders, the
render makes a new client — a render loop that only appears once someone
downstream writes a perfectly reasonable `useEffect`.

---

## 9. `frontend/components/theme-toggle.tsx`

**Purpose** — The control that switches palettes. Without it the light theme
built in `globals.css` is unreachable and half the design system is dead code.

**Analogy** — A dimmer switch, not two lamps. One control, two settings, and
the room remembers where you left it.

### The bug that shaped this file

The first version used the standard next-themes recipe:

```tsx
const [mounted, setMounted] = useState(false);
useEffect(() => setMounted(true), []);
if (!mounted) return <Placeholder />;
```

ESLint rejected it — `react-hooks/set-state-in-effect`, a React Compiler rule:
*"Calling setState synchronously within an effect can trigger cascading
renders."* The rule is right. That pattern costs an extra render on every mount
and exists only to dodge a hydration mismatch.

The fix removes the state entirely: render **both** icons and let CSS choose.

```tsx
<Sun  className="hidden dark:block" />
<Moon className="block  dark:hidden" />
```

The `dark:` variant already matches `.dark` or `[data-theme="dark"]`
(`globals.css`), which next-themes stamps before first paint. The correct icon
is in the first painted frame, with no JavaScript involved.

### Design decisions

- **`aria-label` is static ("Toggle theme").** The server does not know the
  visitor's theme, so a dynamic label ("Switch to light") would be wrong in the
  first render — the same hydration problem in a different costume.
- **Reads `resolvedTheme`, not `theme`.** `theme` is `"system"` for anyone who
  never touched the toggle.

### Common gotchas

- `resolvedTheme` is `undefined` during SSR and on the very first client
  render. Any *rendered output* that depends on it is a hydration bug; using it
  inside an `onClick` (which only fires post-hydration) is safe.

### Interview questions

**Q: A component must render differently on the client than on the server.
What are your options, and what does each cost?**
Three. (1) `useState` + `useEffect` — simple, but costs an extra render and is
now flagged by React's compiler rules. (2) `useSyncExternalStore` with a
distinct server snapshot — React-sanctioned, no mismatch warning, no extra
render; correct when the value must exist in JavaScript. (3) Render both
variants and let CSS choose — zero JavaScript, correct in the first painted
frame, but only possible when the difference is purely visual. Prefer (3) when
it applies, then (2), and treat (1) as legacy.

---

## 10. `frontend/lib/navigation.ts`

**Purpose** — One list of the app's destinations, consumed by both the sidebar
and Cmd+K. Without it the two drift and a new page is unsearchable.

**Analogy** — A building directory in the lobby. The lift buttons and the
printed board read from the same list, so a new floor cannot exist on one and
not the other.

### New concept: `satisfies`

`as const satisfies readonly NavItem[]` type-checks the literal against a shape
**without widening it**. `as NavItem[]` would erase the literal types and let a
typo through as `string`; `satisfies` validates and keeps `"/dashboard"` as the
literal `"/dashboard"` for autocomplete.

### Main pieces

| Piece | What it does | When it runs |
|---|---|---|
| `NAV_ITEMS` | The destinations, with search keywords | Import time |
| `isActivePath()` | Which item owns the current URL | Every render of the nav |
| `breadcrumbsFor()` | Derives the top-bar trail from the URL | Every render of the top bar |

### Design decisions

- **`isActivePath` special-cases `/dashboard`.** Prefix matching alone would
  light up the root entry on every child route, so two items look active at
  once — the classic sidebar bug where "Home" never turns off.
- **Breadcrumbs are derived from the URL, not passed down.** A new route gets a
  breadcrumb for free and no page can forget to set one.
- **UUID segments are dropped from the trail.** `a3f2-…` tells a user nothing;
  the page renders the real name once the record loads.
- **`keywords` exist only for the palette.** They let someone find "Usage" by
  typing "billing" or "quota" without cluttering the sidebar label.

### Interview questions

**Q: Why derive breadcrumbs from the pathname instead of having each page
declare its own?**
Because a declaration is a duplicate of information the router already holds,
and duplicates go stale silently. Deriving means a new route is correct by
default and a moved route updates itself. The tradeoff is that URL segments are
not always human-readable — ids in particular — which is why they are filtered
here and the page supplies the real name for its own record.

---

## 11. `frontend/components/command-palette.tsx`

**Purpose** — Cmd+K: keyboard-first navigation and actions. PHASE4 §4 wants it
shipped in 4.0, not bolted on later.

**Analogy** — Spotlight on a Mac. You stop hunting through menus and just say
where you want to be.

### New concept: `cmdk`

The library shadcn's `Command` wraps. It owns fuzzy filtering, arrow-key
selection, and the ARIA combobox roles (`role="combobox"`, `aria-expanded`,
`aria-activedescendant`, and the listbox/option relationship). The
accessibility wiring alone is more code than the palette.

### Why 4.0 and not 4.8

Retrofitting a palette means auditing every action in the app for a command
entry, which never happens. Building it first makes "does this action have a
command?" a question you answer while writing the action.

### Design decisions

- **Context provider, not props.** The openers (top-bar button, empty-state
  hints) and the dialog sit on opposite sides of the layout tree and share no
  useful ancestor besides this one.
- **`event.preventDefault()` on the shortcut.** Ctrl+K is Chrome's "search from
  address bar" and Cmd+K is a link shortcut in some editors. Once we claim it we
  must claim it fully — a palette that opens *and* moves focus to browser chrome
  is worse than none.
- **Both `metaKey` and `ctrlKey` are accepted.** One branch, and it still works
  for the Mac user on an external PC keyboard.
- **Every command closes the dialog first, then acts.** Navigating while it is
  open leaves it covering the page it just navigated to, and Base UI's focus
  trap keeps the keyboard inside a dialog whose contents are now stale.
- **The "Sign out" item advertises no keyboard shortcut.** An earlier draft
  rendered `⇧⌘Q` next to it; nothing implemented that binding. A shortcut hint
  for a shortcut that does not exist is a lie in the UI.

### Common gotchas

- **`CommandItem` must be inside a `CommandGroup`.** cmdk uses the group for
  heading rendering and filtering bookkeeping.
- **cmdk matches against `value`, not the rendered children.** Keywords must be
  folded into `value` or "billing" will never find "Usage".

### Interview questions

**Q: Why must a command palette close before it navigates, rather than after?**
Because a modal dialog owns focus. Navigation swaps the page underneath while
the dialog is still mounted and still trapping focus, so the keyboard is
confined to a dialog describing the previous page. Closing first releases the
trap and returns focus to the document, and only then does the route change —
which is also the order a screen reader can narrate coherently.

---

## 12. `frontend/components/shell/sidebar.tsx`

**Purpose** — The persistent left rail: org switcher, nav rows, user menu,
theme toggle. It is the frame every page is seen through.

**Analogy** — The spine of a ring binder. Pages come and go; the tabs stay put.

### New concept: Clerk's `OrganizationSwitcher`

A prebuilt component listing the user's orgs and setting the active one. It is
not cosmetic: the active org changes the `org_id` claim inside the session
token, and that claim is what the FastAPI backend scopes every query on. So
switching here really does switch tenants — the browser does not choose the
tenant, it chooses which token to hold.

### Design decisions

- **240px wide, 36px nav rows** (PHASE4 §4). 36px is dense enough that five
  destinations read as one glanceable list rather than a scrollable menu; 240px
  fits the longest label without truncation while leaving the content column
  its full ~1200px.
- **The org switcher block is 56px tall, matching the top bar.** The two align
  into one continuous horizontal rule across the window.
- **Hidden below `md`.** A 240px rail on a 375px phone leaves 135px of content
  — not a smaller version of this UI, a broken one. Mobile gets the same nav in
  a sheet from the top bar.
- **`aria-current="page"` on the active link.** Colour alone is not a state; a
  screen reader must be told which item is current.
- **`strokeWidth={1.5}` on every icon.** Lucide's default 2px out-weighs 13px
  label text and makes the rail read heavy. This is the deviation from PHASE4
  §4's Phosphor recommendation — at 1.5 Lucide reads like Phosphor Regular, and
  one icon set avoids fighting shadcn's internals, which import Lucide.
- **`userProfileMode="modal"`.** Without it the avatar menu links to Clerk's
  hosted account page and the user leaves the dashboard entirely.

### Interview questions

**Q: The sidebar lets a user switch organization. Where is that switch actually
enforced?**
In the token, and then on the server. Clerk mints a session token whose
`org_id` claim reflects the active organization; the API verifies that token's
signature and issuer and reads `org_id` from it, never from the request body or
a header the client controls. The sidebar is therefore a UI for choosing which
credential to present, not a permission grant — a user who forges the UI state
still holds a token for the org they are actually a member of.

---

## 13. `frontend/components/shell/usage-pill.tsx`

**Purpose** — Shows messages-used against the plan cap in the top bar. Without
it a user hits a hard 429 mid-conversation with no warning, which reads as a
broken product rather than a full quota.

**Analogy** — A fuel gauge. Nobody wants a light that only comes on when the
engine has already stopped.

### New concept: `AbortController`

An object with a `signal` you hand to `fetch` and an `abort()` you call to
cancel it. Returned from the effect's cleanup, it cancels the request when the
component unmounts, so a slow response cannot `setState` on a component that is
gone — and in React 18+ development, where effects are deliberately
double-invoked, it prevents a duplicate request every time.

### Design decisions

- **Shows the FLOW limit (messages), not the stocks (chatbots, documents).** A
  stock limit is discovered when you try to exceed it and the fix is obvious —
  delete one. A flow limit ends your service mid-sentence and cannot be fixed by
  tidying up, so it is the one that must be visible before it bites.
- **Failure is silent.** This is ambient information; a failed usage fetch must
  never produce a toast that interrupts what the user is actually doing.
  Rendering nothing is the correct failure mode.
- **Three tones at 0 / 80% / 95%.** A gauge that only changes at 100% is a
  light that comes on after the engine stops.
- **`.tabular` on the numbers.** Without tabular figures the pill's width
  twitches as the count ticks 999 → 1000 and the breadcrumb beside it jumps.
- **A `Skeleton` while loading, not a spinner or nothing.** Reserving the space
  prevents the top bar reflowing when the number arrives.

### Common gotchas

- `messages_limit` of 0 would divide by zero. Treated as "no quota configured".

### Interview questions

**Q: Why return `controller.abort` from an effect rather than a `cancelled`
boolean flag?**
The flag only prevents the state update; the request still runs to completion,
still occupies a connection, and still costs the server work. `abort()` tears
down the actual request. The flag pattern is a workaround for APIs that cannot
be cancelled — `fetch` can be, so use it.

---

## 14. `frontend/components/shell/top-bar.tsx`

**Purpose** — Breadcrumb, the Cmd+K search affordance, the usage pill, and the
mobile nav trigger.

**Analogy** — The floor indicator and buttons inside a lift. The shaft is the
sidebar; this tells you which floor you are on.

### New concept: `useSyncExternalStore` for server/client divergence

The modifier key label is `⌘` on macOS and `Ctrl` elsewhere — a value the
server cannot know. `useSyncExternalStore(subscribe, getSnapshot,
getServerSnapshot)` is React's sanctioned answer:

```ts
const isMac = useSyncExternalStore(
    () => () => {},                                  // nothing to subscribe to
    () => /mac|iphone|ipad/i.test(navigator.userAgent),
    () => false,                                     // server snapshot
);
```

React renders `"Ctrl"` during SSR, then reconciles to the client snapshot during
hydration **without** a mismatch warning and without the extra render a
`useState` + `useEffect` pair costs. The subscribe function is a no-op because
the platform never changes mid-session.

### Design decisions

- **The shortcut is advertised on the control that performs it.** A palette
  nobody knows about is dead weight; the `⌘K` kbd hint is how anyone learns it
  exists.
- **The current page's breadcrumb is not a link.** A link to where you already
  are is a dead control.
- **`min-w-0` on the breadcrumb's flex container.** Flex children default to
  `min-width: auto`, so they refuse to shrink below their content; without this
  the breadcrumb pushes the usage pill off-screen instead of truncating.
- **The mobile nav closes in the link's `onClick`, not in an effect watching
  `pathname`.** Same result, one render fewer, and it is the event that caused
  the change — an effect watching the URL is an *inference* about it. (This was
  also the third `react-hooks/set-state-in-effect` error.)
- **44px tap targets on mobile** (`size-11`, `h-11`), against 36px on desktop.

### Interview questions

**Q: `min-w-0` shows up constantly in flex layouts. What is it fixing?**
Flex items have `min-width: auto` by default, which means they refuse to shrink
below their intrinsic content width. A long unbroken string or a wide table
therefore expands its flex parent instead of overflowing, pushing siblings out
of the container. `min-width: 0` restores the ability to shrink, which is what
makes `truncate` and `overflow-x: auto` behave as expected inside a flex row.

---

## 15. `frontend/app/(dashboard)/layout.tsx`

**Purpose** — Assembles the shell — sidebar, top bar, ~1200px content column —
and holds the auth gate for every page beneath it.

**Analogy** — A picture frame you hang once and slide different prints into.

### New concept: route groups

A folder in parentheses — `(dashboard)` — shares a layout but contributes
**nothing to the URL**. So `/dashboard/usage` gets the shell without
`(dashboard)` appearing in the path, and the marketing page and sign-in screens
sit outside the group and never pay for a sidebar they do not show.

Because Next preserves layouts across navigations within a group, the sidebar
and top bar mount **once**. Moving between pages re-renders only `<main>` — no
nav flash, no re-fetch of the usage pill, and the command palette's open state
survives a route change.

### The auth gate lives here

```ts
const { orgId } = await auth.protect();   // redirects to sign-in if no session
if (!orgId) redirect("/select-org");      // org gate
```

`auth.protect()` in a Server Component redirects unauthenticated *document*
requests to sign-in (and returns 404 for non-document requests, so an API route
does not leak the existence of a resource). The org check is separate because
"signed in" and "able to do anything" are different states here: every backend
resource is org-scoped, so a session with no active org would render this shell
and then 403 on every request inside it.

Neither check is the security boundary — the API re-reads `org_id` from the
verified token on every call and ignores anything the client sends.

### Design decisions

- **`h-dvh`, not `h-screen`.** On mobile Safari `100vh` is the viewport
  *without* browser chrome, so a full-height layout ends up scrolled under the
  address bar. `dvh` tracks the real one.
- **`min-w-0` on the content column**, so a wide table inside `<main>` scrolls
  within its own container instead of stretching this flex child and pushing
  the sidebar off-screen.
- **`max-w-[1200px]` on the inner container** (PHASE4 §4). Beyond that, line
  length and eye travel make a dashboard harder to read, not easier.

### Interview questions

**Q: What does a Next.js route group buy you that a normal folder does not?**
Layout scoping without URL cost. A normal folder that shares a layout also adds
a path segment, so you would be choosing between a URL you want and a layout
you want. A group lets several routes share chrome — and lets sibling groups
have *different* chrome — while the URLs stay whatever the product needs. It is
also the idiomatic place for a shared auth gate, since a group layout is on the
render path of every route inside it.

---

## 16–17. `page-header.tsx` and `coming-soon.tsx`

**Purpose** — One title/description/actions row every page reuses, and an
honest placeholder for routes whose sub-phase is not built.

**Analogy** — Chapter headings set from one template; and a "Gallery opens in
March" sign instead of a locked door with no notice.

### Design decisions

- **The `<h1>` is defined in exactly one place.** Every page owning its own
  heading markup is how an app ends up with two `<h1>`s on a screen (invalid,
  and a "what is this page?" question with two answers) or `text-2xl` on one
  page and `text-xl` on the next.
- **`PageHeader` is a Server Component** — no state, no handlers — so it adds
  nothing to the client bundle.
- **`max-w-[75ch]` on the description.** `ch` units cap the measure at roughly
  75 characters regardless of font size. Long measures are why dashboard copy
  goes unread.
- **`ComingSoon` names its sub-phase.** A destination that exists in the
  sidebar and in Cmd+K but renders a blank page is indistinguishable from a
  crash; one that says which slice of work it awaits is a status report. Each is
  deleted as its sub-phase lands — any surviving to the end of Phase 4 is a bug.
- **Empty states use shadcn's `Empty` primitive**, not an improvised centred
  `div`, so every empty state in the app shares one layout.

---

## 18–21. The four dashboard routes

`app/(dashboard)/dashboard/{page,conversations,usage,settings}/page.tsx`.

**Purpose** — Give every sidebar destination something real to render so the
shell can be exercised end to end. Without them Cmd+K navigates into 404s.

**Analogy** — Numbered doors on an empty corridor. The building is done; the
offices move in one by one.

### New concept: per-page `metadata`

Each Server Component page exports `metadata: { title: "Usage" }`. The root
layout's `title.template` (`"%s · RAG SaaS"`) appends the app name, so every
browser tab is correct with one line per page and the suffix is defined once.

---

## 22–24. Auth routes

`app/sign-in/[[...sign-in]]`, `app/sign-up/[[...sign-up]]`, `app/select-org`.

**Purpose** — The destinations `auth.protect()` redirects to. Without them
protected routes bounce into 404s.

**Analogy** — Reception, registration, and "which company are you visiting?" —
three desks before the lift.

### New concept: the optional catch-all segment `[[...slug]]`

Double brackets match the route **and** any sub-path. Clerk needs this because
a login is not one page: it navigates to `/sign-in/factor-two`,
`/sign-in/sso-callback`, and others under the same URL. A plain `page.tsx`
404s the moment a user has 2FA enabled or signs in with Google — the kind of
bug that only appears for the accounts you did not test with.

### Design decisions

- **`hidePersonal` on both org components.** Clerk's personal workspace has no
  organization id, so a user who picked it would be right back in the no-org
  state `/select-org` exists to resolve.
- **`/select-org` redirects away if `orgId` is already set.** Otherwise a user
  who picks an org and then hits Back lands on a chooser for a choice already
  made.
- **`/select-org` calls `auth.protect()` too.** It is behind login but ahead of
  the org gate — the one route in that state, which is exactly why the
  dashboard layout's redirect must not apply to it.

---

## 25. `frontend/app/page.tsx`

**Purpose** — The public root. Signed-in users go straight to the dashboard;
everyone else gets a way in.

**Analogy** — A front door with a keycard reader: members walk through, visitors
are pointed at reception.

### New concept: `auth()` in a Server Component

Reads the session on the server before any HTML is sent, so the redirect costs
zero client JavaScript and never flashes the wrong page. The client-side
alternative — render, then `useEffect` into `router.push` — shows a signed-in
user the marketing copy for a frame first, which is what every "why does my app
blink on load" question is about.

### Design decisions

- **Deliberately thin.** Marketing is not this phase's job, and PHASE4 §8 is
  explicit that no marketing style skill is invoked mid-build.

---

## Sub-phase 4.0 — verification

`npm run build` and `npm run lint` both clean. With the dev server running and
no session:

| Request | Result |
|---|---|
| `GET /` | 200 |
| `GET /dashboard` | 307 → `/sign-in?redirect_url=…%2Fdashboard` |
| `GET /sign-in` | 200 |
| `GET /select-org` | 307 → `/sign-in?redirect_url=…%2Fselect-org` |

Served CSS contains both palettes (`--primary: #7c6bf0` and `--primary:
#5b48d6`) and the generated utilities resolve through variables, which is what
proves the runtime theme switch works:

```
.bg-surface        { background-color: var(--card) }
.bg-elevated       { background-color: var(--elevated) }
.bg-accent-subtle  { background-color: var(--primary-subtle) }
.text-accent-solid { color: var(--primary) }
.ease-swift        { transition-timing-function: cubic-bezier(.32,.72,0,1) }
.rounded-lg        { border-radius: 12px }
.tabular           { font-variant-numeric: tabular-nums; font-feature-settings: "tnum" }
```

**Not verified, and why.** No Clerk instance is configured yet — the root
`.env` has no `CLERK_*` values and `frontend/.env.local` is a blank copy of the
template. The dev server fell back to Clerk's *keyless mode*, which is enough
to prove routing, redirects, and rendering, but a real sign-in, the org
switcher, and the usage pill's live fetch remain untested until real keys exist.
The PLAN §6 "done when" for 4.0 — *log in, see the empty shell in both themes,
Cmd+K opens* — is therefore **partially** proved: the shell and the palette
render, the login round-trip does not.

---

# Sub-phases 4.1–4.3 — bots, sources, playground

Built in one pass at the user's request ("build all files"), in the agreed
order. Two small extra files were needed and are called out where they appear:
`bot-tabs.tsx` (active-tab state needs the browser URL) and `bots/page.tsx`
(keeps a breadcrumb from linking to a 404). Two small edits: `isActivePath` in
`lib/navigation.ts`, and a shared `describeApiError` in `lib/api.ts`.

Concepts introduced here live in LEARNING.md: **React/Next.js mental model
(server vs client components)**, **Optimistic UI & rollback**, **Polling**.

---

## 26. `frontend/components/chatbots/new-bot-dialog.tsx`

**Purpose** — The "New bot" form: a name and optional instructions. Without it
there is no way to create a bot from the UI, and every later screen is
unreachable.

**Analogy** — The form at a hotel desk: two lines to fill in; the room number,
key and wifi password are the hotel's job, not yours.

### Main pieces
- **`NewBotDialog({ onCreate, existingNames, trigger })`** — renders its own
  trigger button and a controlled Base UI `Dialog`.
- **`validate(name)`** — runs on submit: empty, too long (120, mirrors the
  backend's `max_length`), or a name already in `existingNames`.
- **`handleSubmit`** — trims input, sends `system_prompt: null` (not `""`) when
  empty, calls `onCreate`, closes immediately.
- **`useId()`** — unique ids for `<label htmlFor>` / `aria-describedby`.

### Flow
1. Click trigger → `open=true` → name input auto-focuses.
2. Type → state updates; any visible error clears as soon as you type.
3. Enter or "Create bot" → `<form onSubmit>` → validate → `onCreate(input)` →
   close → `reset()`.

### Gotchas
- **It does not await the API.** The grid owns the request and the rollback;
  awaiting here would put a spinner inside a modal — the wait optimistic UI is
  meant to remove.
- **`""` vs `null`.** The backend treats `null` as "use the default grounded
  prompt" and `""` as a deliberate empty instruction.
- **Hardcoded ids break with two instances.** The header button and the
  first-run screen can both render this dialog; `useId` keeps each label
  pointing at its own input.
- **Client validation is a convenience.** The server still answers 409 for a
  duplicate name (another tab could have created it); the grid shows that as a
  toast.

### Interview questions
**Q: Why a `<form>` with `onSubmit` instead of `onClick` on the button?**
The browser then handles Enter-to-submit and submit-button semantics for free.
An `onClick` handler loses Enter in the text field unless you add a key
handler — code that already exists in the platform.

**Q: If the server validates anyway, why validate in the client?**
Speed and clarity for the common mistake — an inline message beats a card that
appears and then vanishes. It is never the security check; a client can be
bypassed with curl.

---

## 27. `frontend/components/chatbots/bot-grid.tsx`

**Purpose** — The bot list: skeleton while loading, a first-run screen when
there are none, cards when there are some, and new bots that appear instantly.
It also owns the create request.

**Analogy** — A restaurant writing your order on the board the moment you ask,
then crossing it out with an apology if the kitchen is out of it.

### Main pieces
- **`LoadState`** — a discriminated union `loading | error | ready`. One state
  variable instead of three booleans, so "loading AND error" cannot exist.
- **`createBot(input)`** — the optimistic create (see Flow).
- **`GridBot = Chatbot & { pending?: boolean }`** — a pending row has a
  temporary id (`temp-<uuid>`) the server has never seen, so it renders as a
  non-link `div` with `aria-busy`.
- **`BotCard`, `StatusBadge`** — name, instructions preview, status dot + text,
  created date. The text carries the meaning; the dot is decoration.
- **`GridSkeleton`** — same grid and card height as real cards: no layout jump.
- **`FirstRun`** — the empty state names the three steps of the product.
- **`describeError`** — plan-limit 429 gets a specific sentence; everything
  else goes through `describeApiError`.

### Flow
1. Mount → `listChatbots` with an `AbortController` → `ready` or `error`.
2. Create → insert placeholder at the top → `api.createChatbot`.
3. Success → replace the placeholder (matched by temp id) with the server's
   bot → `router.push(/dashboard/bots/<id>/sources)`.
4. Failure → filter the placeholder out → error toast with the real reason.

### Gotchas
- **Functional `setState(prev => …)` everywhere.** The request takes a second;
  a second create in that window would be overwritten by a stale captured list.
- **A pending card must not be a link** — `/dashboard/bots/temp-…` is a 404.
- **"Try again" bumps an `attempt` counter** that the effect depends on, rather
  than calling the fetch by hand — one code path, one abort.
- **Not shown yet:** document count and last-active per bot (PHASE4 4.1 lists
  them). `ChatbotOut` has neither field, and fetching documents per card is an
  N+1 request pattern (one request per card on top of the list request). It
  needs a backend field — left for 4.8.

### Interview questions
**Q: How do you roll back an optimistic insert correctly?**
Give the placeholder a client-generated id, and on failure remove *by that id*
with a functional update. Never restore a snapshot of the whole list taken
before the request — anything that changed in between (another create, a
delete) would be silently undone.

**Q: Why a discriminated union for load state?**
It makes impossible states unrepresentable. With `isLoading`, `error` and
`data` as separate variables you can render "loading" and "error" at once, and
TypeScript cannot help; with a union, `state.bots` only exists when
`kind === "ready"`.

---

## 28. `frontend/app/(dashboard)/dashboard/page.tsx`

**Purpose** — Replaces the "Not built yet" placeholder; sets the tab title and
mounts `<BotGrid />`.

**Analogy** — The frame on the wall: it names the picture; the picture is the
grid.

### Pieces & flow
A Server Component exporting `metadata` (only server modules can) and rendering
the client grid. Data is fetched in the browser because the grid has to hold
the list in client state for optimistic inserts anyway — fetching on the server
too would mean two sources of truth for one list.

### Gotcha
`export const metadata` in a file marked `"use client"` is a build error; that
is why the title lives here and not in the grid.

---

## 29. `frontend/components/chatbots/bot-tabs.tsx` *(extra file)*

**Purpose** — The Sources / Playground tab bar. Its own client component
because the active tab depends on the URL, and only the browser knows the URL
after a client-side navigation. The layout around it stays a Server Component.

**Analogy** — The "You are here" dot on a mall map: the map is printed once;
the dot moves.

### Pieces
- `TABS` — Conversations and Settings join in 4.4/4.5. Unbuilt tabs are left
  out rather than shown disabled.
- `usePathname()` + prefix match → `aria-current="page"` on the active link.

### Gotchas
- **Links, not `role="tablist"`.** ARIA tabs are for panels swapped in place on
  one page. These change the URL and work with Back, so they are navigation.
- `min-h-11` (44px) keeps the tap target accessible on touch screens.

---

## 30. `frontend/app/(dashboard)/dashboard/bots/[botId]/layout.tsx`

**Purpose** — The frame around every per-bot page: bot name as the `<h1>`, a
description, the tabs. Without it each tab would re-fetch and re-render the
header, and switching tabs would flash.

**Analogy** — A folder's cover: the name is printed once; you flip between the
tabbed sections inside.

### Main pieces
- **`getBot = cache(async botId => …)`** — fetches the bot **on the server**
  with the user's Clerk token (`auth().getToken`) through the same
  `createApiClient` the browser uses.
- **`generateMetadata`** — sets the tab title to the bot's name.
- **`notFound()`** on 404 or 422; other errors are re-thrown to the error
  boundary.

### Flow
1. Request `/dashboard/bots/<id>/sources` → `params` resolves → `getBot(id)`.
2. `generateMetadata` and the layout both call `getBot` — `cache()` makes that
   one API request.
3. Render header + `<BotTabs>` + the tab page as `children`.

### Gotchas
- **`params` is a Promise** (Next 15+). Forgetting `await` gives you
  `undefined` ids and a request to `/api/bots/undefined`.
- **`cache()` is per-request.** A module-level `Map` cache here would serve one
  tenant's bot to the next visitor — a cross-tenant leak.
- **422 → 404.** FastAPI returns 422 for a malformed UUID; to a user that is
  the same as a missing page. Another org's bot is a 404 from the API (not
  403), so the page never confirms the id exists.

### Interview questions
**Q: What does React `cache()` do, and why not a global memo?**
It memoizes a function for the duration of one server render — every component
in that request that calls `getBot("x")` shares one promise. A global memo
lives across requests and therefore across users; with per-user auth that is a
data leak, not an optimization.

**Q: Why fetch the bot on the server here but on the client in the grid?**
The layout's data is read-only on that page and needed before first paint (the
`<h1>` and title), so server fetching means no loading flash and no extra
client JS. The grid's data is mutated optimistically in the browser, so it has
to live in client state anyway.

---

## 31. `frontend/app/(dashboard)/dashboard/bots/[botId]/page.tsx`

**Purpose** — `/dashboard/bots/<id>` has no content of its own; it redirects
(307) to the Sources tab so every tab has exactly one URL.

**Analogy** — A building's main entrance that leads straight into reception.

**Gotcha** — `redirect()` works by throwing a special error. Calling it inside
a `try/catch` swallows the redirect; keep it outside any `try`.

## 32. `frontend/app/(dashboard)/dashboard/bots/page.tsx` *(extra file)*

**Purpose** — The breadcrumb is derived from the URL, so on a bot page it shows
"Dashboard › Bots › Sources", and "Bots" links to `/dashboard/bots`. The list
lives at `/dashboard`; this redirect keeps that crumb from being a 404.

## `lib/navigation.ts` and `lib/api.ts` edits

- `isActivePath("/dashboard", …)` now also matches `/dashboard/bots/*`, so the
  sidebar's "Chatbots" item stays highlighted inside a bot.
- `describeApiError(error)` — one user-facing sentence for any thrown value
  (5xx errors include the request id). Used by the grid, the document list,
  the sources page and the chat panel instead of four copies.

---

## 33. `frontend/components/sources/upload-zone.tsx`

**Purpose** — Drag-and-drop upload with a real "Choose files" button. Checks
type (PDF/DOCX/TXT/MD) and size (≤ 25 MB) locally before any bytes leave the
browser, mirroring `SUPPORTED_SUFFIXES` and `max_upload_bytes` on the server.

**Analogy** — A letterbox with a sign: it accepts envelopes, says which sizes
fit, and you can also hand the letter to the clerk (the button).

### New concept: the HTML Drag and Drop API
The browser fires `dragenter → dragover (repeatedly) → dragleave | drop` on the
element under the pointer; `event.dataTransfer.files` holds the dropped files.
Used directly instead of a library like `react-dropzone` because the whole need
is ~40 lines and the platform already does it.

### Main pieces
- **`accept(fileList)`** — the single entry for both drop and picker; splits
  into accepted / rejected and toasts the rejections in one message.
- **`dragDepth` ref** — a counter of entered-minus-left elements.
- **`hasFiles(event)`** — ignore drags of text or links.
- Hidden `<input type="file" multiple accept=…>` opened by the button.

### Flow
Drag in → depth++ → highlight → drop → `preventDefault` → `accept` →
`onFiles(accepted)`. Or: click button → native picker → `onChange` → `accept`
→ reset `input.value`.

### Gotchas
- **No `preventDefault` on `dragover` = no drop.** The browser then opens the
  PDF in the tab, navigating away from the dashboard.
- **`dragleave` fires when crossing child elements.** A boolean flickers off
  over the icon; the depth counter reaches 0 only when the pointer truly left.
- **Reset `input.value` after `onChange`**, or choosing the same file again
  (retry after a failure) fires no event.
- **Drag-and-drop is mouse-only** — the button is the accessible path, not a
  fallback.

### Interview question
**Q: Why validate file type on the client if the server checks too?**
Fast, specific feedback ("unsupported type") without uploading 25 MB first.
The server check is the real one — the `accept` attribute and the suffix check
are both trivially bypassed.

---

## 34. `frontend/components/sources/document-list.tsx`

**Purpose** — Shows each document's status — Queued → Reading and indexing →
Ready (with passages and pages) or Failed (with the real error) — and updates
it live. Also owns delete-with-confirm. Without it you would refresh the page
to find out whether ingestion finished.

**Analogy** — A parcel tracking page that refreshes itself every couple of
seconds until the parcel is delivered, then stops.

### Main pieces
- **`useDocuments(chatbotId)`** — a custom hook: initial load, polling,
  `upsert`, optimistic `remove`, `retry`.
- **Polling effect** — runs only while `hasUnfinished` is true; a `setTimeout`
  chain every 2s; skips the request while the tab is hidden.
- **`localVersion` ref** — discards poll responses that started before a local
  change.
- **`DocumentList`** — presentational: error / skeleton / empty / rows, plus
  one shared confirm `Dialog`.
- **`StatusText`** — icon + copy + detail, with `aria-live="polite"`.

### Flow
1. Mount → `listDocuments` → `documents`.
2. Any doc `pending`/`processing` → `hasUnfinished = true` → polling starts.
3. Every 2s: if the tab is visible, fetch; apply only if no local change
   happened meanwhile; schedule the next tick after this one finishes.
4. All docs terminal → `hasUnfinished = false` → effect cleanup stops polling.
5. Delete → confirm dialog → row removed now → API → on failure, re-inserted at
   its old position + toast.

### Gotchas
- **`setInterval` piles up** overlapping requests on a slow API, and their
  responses can land out of order. The chain schedules after completion.
- **Depend on the boolean, not the array.** `[documents]` as a dependency would
  tear down and restart the poller on every status change.
- **Stale poll after a local change** would make a just-uploaded row vanish
  for one tick or a deleted row reappear — hence `localVersion`.
- **Re-uploading identical bytes returns the existing row** (server dedupe), so
  it is `upsert`, not insert.
- **Failed docs show the backend's message verbatim** because most causes
  (scanned PDF, encrypted file) are user-fixable.

### Interview questions
**Q: When would you choose polling over WebSockets or SSE here?**
When updates are short-lived and infrequent. Ingestion takes seconds, then
nothing changes until the next upload. Polling needs no persistent connection
or server push infrastructure, and stops completely when idle. WebSockets fit
many clients watching constantly changing state.

**Q: How do you avoid a race between a polling response and a user action?**
Version the local state: bump a counter on every local mutation, record it when
a poll starts, and drop the response if it changed. Alternatives: abort the
in-flight poll on mutation, or merge rows by `updated_at`.

---

## 35. `frontend/app/(dashboard)/dashboard/bots/[botId]/sources/page.tsx`

**Purpose** — Connects the upload zone to the document list: tracks files
still being sent, then hands each server record to the polled list.

**Analogy** — The mailroom between the front door (upload zone) and the
tracking board (document list).

### Pieces & flow
- `useParams()` for `botId` (a client page; the `params` prop would be a
  Promise needing React's `use()`).
- `uploadOne(file)` → add an "Uploading…" row → `api.uploadDocument` →
  `upsert(record)` (status PENDING switches polling on by itself) → remove the
  uploading row in `finally`.
- `handleFiles` fires uploads in parallel; each settles independently.
- A document-cap 429 says "delete one or upgrade" — it is a stock limit, so
  deleting frees a slot.

### Gotcha
Uploading rows are **not** `DocumentRecord`s: they have no server id, so they
have no delete button — there is nothing to delete yet.

---

## 36. `frontend/components/playground/citation-chips.tsx`

**Purpose** — Shows the sources behind an answer as chips: `[1] handbook.pdf ·
p. 4`, with a tooltip for the full name, page range and relevance score. This
is the trust signal: an answer with a visible source can be checked.

**Analogy** — Footnotes in a textbook, shaped like tags you can hover.

### Pieces
- `pageLabel` — `p. 4`, `pp. 4–6`, or nothing for TXT/MD (no pages).
- Each chip is a `<button>` purely so keyboard users can focus it and see the
  tooltip.
- Key = citation label + `document_id` — one document can be cited twice.

### Gotchas
- Hover-only UI is invisible to keyboard and touch users; a focusable trigger
  fixes keyboard, and the visible chip text already carries the essentials.
- The relevance score is the reranker's raw score — useful when debugging
  retrieval, not a probability.

---

## 37. `frontend/components/playground/chat-panel.tsx`

**Purpose** — The playground chat: ask a question, watch the answer stream in
word by word, see citations, timing, refusals and errors. This is the demo
screen.

**Analogy** — A live caption feed: words appear as they are spoken, and the
speaker's references are listed when they finish.

### New concept: consuming an async generator in React
`api.streamChat` is an `async function*` (a function that `yield`s values over
time). `for await (const frame of stream)` pulls one parsed SSE frame at a
time; each frame becomes one `setMessages` call. Leaving the loop (break,
abort, error) runs the generator's `finally`, which releases the network
reader.

### Main pieces
- **`ChatMessage`** — role, content, and for assistants a `status`
  (`streaming | done | error | stopped`), citations, `refused`, timings.
- **`send(question)`** — appends user + empty assistant message, opens the
  stream, switches on `frame.event`.
- **`patch(id, update)`** — functional update of one message by id.
- **`AbortController` in a ref** — the Stop button and unmount both abort.
- **`stickToBottom` ref + `useLayoutEffect`** — auto-scroll only while the user
  is near the bottom.
- **`chatErrorMessage`** — three different 429s → three different sentences.

### Flow
1. Enter → `send` → two messages appended, input cleared, `streaming=true`.
2. `meta` → store `conversation_id` (follow-ups stay in one thread).
3. `token`* → append text; a caret blinks at the end.
4. `done` → citations, `refused`, `latency_ms`, `ttft_ms`.
   `error` → message shown on that answer.
5. Stream ends with neither → "connection closed before the answer finished".
6. `finally` → `streaming=false`, focus back to the input.

### Gotchas
- **HTTP 200 ≠ success.** An SSE `error` frame arrives on a 200; only `done`
  proves the answer completed.
- **IME composition.** Enter while typing Japanese/Chinese confirms a
  character; `event.nativeEvent.isComposing` stops that from sending.
- **`aria-busy` while streaming** stops screen readers from announcing each
  token; they read the finished answer once.
- **Plain text, not Markdown.** React escapes text, so model output cannot
  inject HTML. Markdown would need a parser plus a sanitizer — later polish.
- **`client_message_id`** is the idempotency key; a retried request replays the
  stored answer instead of paying for a second one.
- **Refusal is not an error.** "Not in your documents" is the bot working —
  calm styling, a link to Sources, no red.

### Interview questions
**Q: Why not use `EventSource` for the chat stream?**
It only does GET and cannot set an `Authorization` header. The question goes in
a POST body and auth is a bearer token, so the client reads the stream with
`fetch` + `ReadableStream` and parses frames itself (`lib/api.ts`).

**Q: How do you make "Stop" actually stop generation and cost?**
Abort the fetch with an `AbortController`. That closes the connection, the
server sees the disconnect and stops generating, and the client generator's
`finally` releases the reader. Only hiding the text would leave the server
generating and billing tokens.

---

## 38. `frontend/app/(dashboard)/dashboard/bots/[botId]/playground/page.tsx`

**Purpose** — Unwraps `botId` and mounts `<ChatPanel key={botId} />`.

**Analogy** — A stage door with a nameplate: change the name and a fresh room
is set up behind it.

**Gotcha — the `key`.** Without it, navigating from bot A's playground to bot
B's reuses the same component instance, so A's messages and `conversation_id`
would carry over into B. A new key forces a fresh instance with empty state.

---

## Sub-phases 4.1–4.3 — verification

`npx tsc --noEmit`, `npx eslint .` and `npm run build` all clean; the build
lists `/dashboard/bots`, `/dashboard/bots/[botId]`, `.../sources` and
`.../playground` as dynamic routes.

---

# Sub-phases 4.4–4.8 and the open bugs

Built in one pass at your request ("complete all this"), which overrides the
one-file-at-a-time rule for this request only. Backend first, tests before
code (rule 4), then the screens, then the bug fixes.

---

## 39. `backend/tests/test_dashboard_api.py` (new, written first)

**Purpose** — Pins down the four endpoints the dashboard needs before they
exist: provider list, key rotation, org-wide inbox, daily usage. Most of the
19 tests ask the same question four ways: can org A see or touch org B's data?

**Analogy** — Writing the exam before teaching the class: the endpoints are
"done" when the exam passes, not when they look finished.

### Main pieces
- `sign_in(principal)` — overrides `require_org` only. `require_owner` depends
  on it, so the **real** role check still runs (that is how the member-cannot-
  rotate test is meaningful).
- `_seed_conversation(..., when=)` — fixed timestamps, so ordering and per-day
  counts are deterministic.
- Isolation tests: another org's bot as a filter → **404**, another org's key
  can't be rotated, and the other org's text never appears in a response body.

### Gotchas
- A 404 body is a dict, so a test that indexes it like a list fails with a
  `TypeError` rather than a clean assertion. That was the first red run, and
  it meant "endpoint missing", not "fixture broken".
- Route order: `/providers` and `/usage/daily` must be declared before
  `/{chatbot_id}`, or FastAPI tries to parse them as UUIDs. One test guards it.

### Interview question
**Q: Why return 404, not an empty list, when someone filters by another
tenant's bot id?** An empty 200 confirms the id is a valid UUID that the
server accepted. Combined with timing, that is a probe. A 404 is identical
for "not yours" and "doesn't exist", so nothing leaks.

---

## 40. `backend/app/api/chatbots.py` (edit): providers, daily usage, rotation, override check

**Purpose** — Four additions. `GET /providers` (the model picker's options,
read from the factory), `GET /usage/daily` (chart data), `POST
/{id}/rotate-key` (owner-only), and `_validate_overrides` (rejects an unknown
`llm_provider` at save time).

**Analogy** — The front desk of a hotel: a menu of rooms, a guest-count
ledger, a "re-key my door" service, and a clerk who won't book a room that
doesn't exist.

### Flow — `get_daily_usage`
1. Window = today − (days − 1) … today, in UTC.
2. `SELECT date(created_at), count(*) FROM messages WHERE org_id=? AND
   role='user' AND created_at >= ? GROUP BY 1`.
3. Python fills the missing days with 0 (SQLite has no `generate_series`).
4. Postgres returns `date` objects and SQLite returns strings, so the code
   normalises with `str()`.

### Why user messages, not `usage_records`?
The usage record is one monthly counter with no per-day breakdown. A failed
answer is refunded **and** leaves no message rows, so user messages track
metered messages exactly.

### Gotchas
- `_validate_overrides` complements `resolve_llm`. At chat time, an unknown
  name is ignored (safe: the bot stays online); at save time it is rejected
  (honest: the owner learns now).
- Rotation logs ids only, never the key, old or new.

### Interview question
**Q: The factory already ignores unknown providers. Why validate on save
too?** Two audiences. Chat-time tolerance protects visitors from a typo
taking a bot offline; save-time validation protects the owner from silently
running the default model while believing they pinned a premium one.

---

## 41. `backend/app/api/conversations.py` (edit): `inbox_router`

**Purpose** — `GET /api/conversations?chatbot_id=…`: every thread in the org,
newest activity first, each row carrying bot name, message count and first
question, in **one** SQL query.

**Analogy** — A shared support inbox with a "filter by mailbox" dropdown, where
each row already shows the sender and subject.

### New concept — N+1 and correlated subqueries
Two `scalar_subquery()` columns that refer to the outer conversation row.
Full entry: LEARNING.md → *N+1 queries & correlated subqueries*.

### Gotchas
- The `chatbot_id` filter is resolved through `owned_chatbot` first. A filter
  may narrow a tenant-scoped query, never widen it.
- `Chatbot.org_id == principal.org_id` on the join is belt and braces: it is
  "impossible" to need, and costs nothing.
- `_truncate` collapses newlines so a preview is always one line.
- `chatbot_id: uuid.UUID | None = None`, not `Query(None)`: ruff's B008 flags
  a function call as a default, and FastAPI treats a plain default the same way.

---

## 42. `backend/app/api/chat.py` (edit): public error messages

**Purpose** — The SSE `error` frame used to send `str(exc)`, the vendor's
own error text, to anonymous widget visitors. Now it sends a fixed sentence
per error code (`_PUBLIC_ERROR_MESSAGES`). Test:
`test_an_error_frame_never_forwards_raw_provider_text`.

**Analogy** — A restaurant tells the diner "the kitchen is backed up", not the
supplier dispute that caused it. The manager's log has the full story.

### Gotcha
The full exception is still logged, with the request id. Hiding it from users
must never mean hiding it from operators.

---

## 43. `frontend/lib/citations.ts` + `components/playground/answer-text.tsx` + `citation-chips.tsx` (bug fix)

**Purpose** — Fixes both citation bugs. `[acme-faq.pdf p.1]` markers become
superscript numbers, and each chip shows the same number instead of
repeating the full label.

**Analogy** — Turning inline references into textbook footnotes: a small
number in the sentence, the full reference at the bottom.

### Main functions
- `parseAnswer(content, streaming)` — splits text into text/ref parts.
  Numbers are assigned by **first appearance**, so a marker's number is fixed
  the moment it streams in and never changes. While streaming, a half-arrived
  `[acme-sec` is hidden instead of flashing as raw text.
- `numberCitations(citations, labels)` — matches the server's citation list to
  those numbers (exact label first, then by filename, because models paraphrase
  page ranges). Cited sources come first; retrieved but uncited ones follow,
  unnumbered.
- `AnswerText` — still plain React text nodes plus `<sup>`, never HTML, so
  model output can't inject markup.

### Root cause (bug policy)
`citation.citation` is the full label (`acme-security-faq.pdf pp.1-2`), not a
marker like `[1]`. The chip rendered it **and** `citation.source`, so the name
appeared twice and wrapped inside a fixed `h-7`. The chip is now `min-h-7`
with a number.

### Interview question
**Q: Why number by appearance and not by the server's citation order?** The
citation list arrives only in the final `done` frame. Numbering by it would
renumber every superscript when the stream ends: a visible flicker at exactly
the moment the reader starts reading.

---

## 44. `frontend/components/conversations/conversation-inbox.tsx` + pages (4.4)

**Purpose** — The Conversations screen. List plus transcript, filter by bot,
citations and latency/token stats on every answer, delete a thread. It is
mounted twice: `/dashboard/conversations` (all bots) and the per-bot
Conversations tab (`fixedBotId`).

**Analogy** — An email client: inbox on the left, open message on the right;
on a phone, one screen at a time.

### Flow
1. Load bots (for the filter) and page 1 of the inbox in parallel.
2. Click a row → `getConversation` → transcript.
3. "Load older" → `offset = rows.length`. Duplicates are dropped, because
   offset pagination can repeat a row if new activity reorders the list.
4. Delete is optimistic: the row vanishes now and is restored on failure.

### Gotchas
- Below `lg` the layout stacks, and the list hides while a thread is open, with
  a back button. A transcript squeezed into half a phone is unreadable.
- A native `<select>` for the filter: keyboard, screen reader and mobile
  picker for free.

---

## 45. `frontend/components/settings/bot-settings.tsx` + `bots/[botId]/settings/page.tsx` + `bot-tabs.tsx` (4.5)

**Purpose** — Per-bot Settings tab. Name and instructions editor, model picker
(options from `GET /api/bots/providers`, never hardcoded), widget key with
copy and regenerate (confirm dialog), and a danger zone delete (type the
bot's name to confirm).

**Analogy** — A car's settings menu: comfort settings up top, "factory reset"
at the bottom behind a deliberate confirmation.

### Main pieces
- Each section saves on its own. PATCH is partial, so changing the model never
  re-sends a stale prompt from a form left open in another tab.
- `router.refresh()` after a save re-runs the bot layout's **server** fetch,
  so the page header shows the new name and persona without a reload.
- The model picker keeps other `model_overrides` keys and only sets or
  clears `llm_provider`. "Default" says what default actually means
  (e.g. *Gemini, falls back to Groq*).

### Done-when check
"Change the system prompt, see behaviour change in the playground." The
prompt is read from the bot row on every chat turn, so the next message
uses it. "Switch provider with zero redeploy." `model_overrides` is read per
request by `resolve_llm`, so this needs no restart.

---

## 46. `frontend/components/settings/model-overview.tsx` + `settings/page.tsx` (4.5)

**Purpose** — Replaces the org Settings placeholder with "which model is each
bot running?", linking each bot to its Settings tab.

**Analogy** — The building directory in a lobby, pointing to each office.

---

## 47. `frontend/components/usage/{usage-overview,daily-chart}.tsx` + `usage/page.tsx` (4.6)

**Purpose** — The Usage screen. Three quota meters (messages, documents,
chatbots), a 30-day messages-per-day chart, the current plan and what the
next one unlocks, and a calm "limit reached" banner.

**Analogy** — A phone's data-usage screen: bars against your allowance, a
daily graph, and an "upgrade your plan" card.

### New concept — accessible charts and meters
`role="meter"`, colour plus icon plus word for severity, one tab stop with
arrow keys for the chart, an `aria-live` readout, and a table view. Full
entry: LEARNING.md → *Accessible charts & meters*.

### Math
- Meter share = min(1, used / limit). Amber at ≥ 0.8, red at 1.
- Bar height = messages / niceMax × 100%, where niceMax rounds the busiest day
  up to 1, 2 or 5 × 10ⁿ, kept even so the middle gridline is a whole number.

### Gotchas
- Dates are UTC calendar days and are formatted with `timeZone: "UTC"`, or a
  user west of Greenwich sees every bar a day early.
- Numbers come from the same `_usage()` the API uses to enforce caps, so the
  page and the 429 can't disagree.
- The chat panel's limit state (`LimitReached`) is the same idea in the
  playground: accent styling, never error red, with a "See plans" action.

### Interview question
**Q: Why hand-roll the chart instead of using Recharts?** One series of 30
bars is a flex row and some percentages. A library adds ~100 kB and default
styles to undo. It earns its place for zooming, brushing or many series.

---

## 48. `frontend/components/onboarding/activation-checklist.tsx` + `bot-grid.tsx` edit (4.7)

**Purpose** — Three steps on the Chatbots overview (create a bot → upload a
document → ask a question). Each one's state is derived from real data. The
current step has the only action button, and the card disappears when all
three are done.

**Analogy** — A flight's boarding-pass checklist: the next gate is the only
one highlighted.

### Main pieces
- Step 2 is done when any bot is `ready` (a bot flips draft → ready when its
  first document finishes ingesting), so no extra request is needed.
- Step 3 is done when `listOrgConversations({limit: 1})` returns a row.
- Optimistic placeholder bots are filtered out, so step 1 never ticks before
  the server agrees.

### Gotcha
`setState` directly in an effect for the "no bots" case tripped
`react-hooks/set-state-in-effect`. The fix was to *derive* it during render.

---

## 49. Bug fixes: landing `nativeButton`, billing ticks, bot-grid limit message, placeholder removal

- `app/page.tsx`: three `<Button render={<Link/>}>` lacked
  `nativeButton={false}`, causing the 3 console errors.
- `components/billing/plan-cards.tsx`: `text-accent` → `text-accent-solid`.
  shadcn's `accent` is a hover surface colour, ours is `accent-solid`. Also
  added `motion-reduce:animate-none` to its spinners, and exported `PLANS` so
  the usage page reuses the same plan text.
- `bot-grid.tsx`: the chatbot-cap 429 sends `detail.usage`, not
  `detail.limit`, so the friendly message now handles both.
- `components/shell/coming-soon.tsx` deleted. Its own comment said any
  survivor after Phase 4 is the bug.

Each is recorded in LEARNING.md Common Bugs (the React and SSE entries).

---

## Sub-phases 4.4–4.8 — verification (2026-12-11)

- Backend: 199 tests pass (`--ignore=tests/test_stripe_provider.py`, which
  needs `stripe`, a billing item). `ruff check` and `black --check` clean.
- Frontend: `tsc --noEmit`, `eslint .` and `npm run build` clean.
- Live browser run (Playwright, demo login), with zero console errors after
  fixes: inbox lists 3 real threads (empty shells hidden), thread shows
  superscripts and numbered chips, 3 meters, chart keyboard readout, model
  picker filled from the API, no horizontal scroll at 390px or 320px.
- `alembic upgrade head && alembic check` against Neon: "No new upgrade
  operations detected" (Phase 5 check 1 ✅).
- Widget on `demo/embed-test.html` served from a third origin: launcher,
  iframe, config, POST `/widget/chat` all work. The answer itself failed
  because Qdrant Cloud is unreachable (cluster suspended). The visitor saw the
  calm "temporarily unavailable" message.

### Check against PHASE4 §5 "done when"

| Sub-phase | Done when | Status |
|---|---|---|
| 4.4 | A real widget conversation appears with citations + latency | ✅ Viewer verified on real threads. A *new* widget thread needs Qdrant back. |
| 4.5 | Prompt change changes playground behaviour; provider switch with no redeploy | ✅ Wiring: PATCH → bot row → read on each turn; overrides read per request. Live answer check needs Qdrant. |
| 4.6 | Usage matches DB; graceful "limit reached" state | ✅ Same `_usage()` that enforces caps; calm banner + playground card. |
| 4.7 | A stranger completes the checklist alone | ⚠️ Built. The demo org has finished all steps, so the card is (correctly) hidden. Needs a fresh-org run by a real person. |
| 4.8 | Polish checklist passes | ✅ Skeletons, optimistic deletes, keyboard paths, focus rings, 320px, reduced motion. Not measured: a formal 60fps trace. |
