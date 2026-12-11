# Phase 5 — Embeddable widget

The phase that turns the backend into a *product*. Everything before this was
reachable only by someone holding a dashboard session. Phase 5 makes a chatbot
reachable by an anonymous stranger on a website we have never seen, using a
credential that is published in that site's HTML source.

**Done when** (PLAN §Phase 5): you paste a `<script>` snippet into a plain HTML
file and get a working chatbot on a "client site" you never touched.

The trust model is the whole story of this phase:

| | Dashboard | Widget |
|---|---|---|
| Credential | Clerk session JWT | `pk_...` bot key, public by design |
| Who holds it | a logged-in human | anyone who views source |
| Can do | everything in the org | chat with exactly one bot |
| Bounded by | the session | rate limit + plan cap + origin allowlist |

---

## File 1 — `app/db/tables.py` (edit): `chatbots.widget_settings`

### Purpose

Gives a chatbot the handful of appearance and behaviour values a widget needs
*before its first message* — greeting, accent colour, launcher label, suggested
questions, and the list of domains allowed to embed it. Without this column the
widget has nothing to render on open: every embedded bot is an identical grey
box that says nothing until the visitor types, and there is no way for an owner
to make their bot look like their own product.

### Analogy

A shop's signage and opening hours, kept in the shop's own record rather than
painted onto each customer's door. Change the record once and every storefront
displaying it updates — nobody has to go around repainting doors.

### Why a JSON column and not five real columns

This is the same trade `model_overrides` already made in this table, and it is
worth being explicit about when it is the right one.

Real columns win when a value is **queried, indexed, joined, or constrained**.
Nothing here is any of those. No query will ever say "find every bot whose
accent is `#5B8CFF`". These values are written by one owner in a settings form,
read whole by one widget, and never filtered on.

JSON wins when the set of keys **grows with the product**. It will: Phase 5
needs five keys, and a launcher position, an avatar URL, a locale, and an
office-hours message are all one product meeting away. Five `ALTER TABLE`s on a
hot table to add five checkboxes is a tax with no payer.

The cost is real and must be named: **the database will not validate this.**
Postgres will happily store `{"accent": 42}`. That is why file 3 puts a Pydantic
`WidgetSettings` model at the API edge — the column is a bag of bytes, and the
schema layer is what makes it a typed object. The rule this codebase follows:
*validate at the boundary, store loosely, never read a raw key deep inside the
app.*

### `JSON_COLUMN`, and why it is not plain `JSONB`

Defined near the top of this file:

```python
JSON_COLUMN = JSONB().with_variant(JSON(), "sqlite")
```

`JSONB` is a PostgreSQL type — it does not compile on any other dialect. Several
tests (`test_limits.py`, `test_isolation.py`) build this entire schema in an
in-memory SQLite database so they can run with no Docker. `with_variant` says
"emit JSONB on Postgres, plain JSON on SQLite". On production DDL this is
byte-for-byte JSONB; the variant exists purely so the security tests stay cheap
enough that nobody is tempted to skip them.

**JSONB vs JSON**, since the distinction gets asked about: `JSON` stores the
original text and re-parses it on every read. `JSONB` stores a parsed binary
form — slightly slower to write, much faster to read, and *indexable*. For
anything you will read more than once, JSONB is the default.

### The defaults, and why `server_default` as well as `default`

```python
widget_settings: Mapped[dict] = mapped_column(
    JSON_COLUMN, nullable=False, default=dict, server_default="{}"
)
```

Three separate mechanisms, and they fire in three different situations:

| | Fires when | Needed because |
|---|---|---|
| `nullable=False` | always | `NULL` and `{}` would be two spellings of "no settings", and every reader would need to handle both |
| `default=dict` | the ORM inserts a row without the field | a `Chatbot(...)` built in Python gets `{}`, not an error |
| `server_default="{}"` | the DB inserts a row the ORM did not build | the **migration** backfills existing rows, and a bulk `INSERT` from a script still satisfies `NOT NULL` |

Dropping `server_default` is the classic version of this bug: the model looks
correct, the tests pass, and the migration fails on production because rows
already exist and there is nothing to put in the new `NOT NULL` column.

`default=dict` — the callable, not `default={}`. A mutable default evaluated
once at import time is shared by every row created in the process, so one bot's
settings edit silently appears on another's. This is the same Python trap as a
mutable function argument default, and here it would present as a
cross-tenant data leak, which is the worst possible costume for it to wear.

### Flow of the code

There is no runtime flow — this is a schema declaration. Its execution order is:

1. **Import time.** SQLAlchemy builds the `Chatbot` mapper; the column becomes
   part of the table metadata.
2. **`alembic check`** (file 2) diffs this metadata against the live database
   and reports the column as missing until the migration exists.
3. **Row creation.** `default=dict` supplies `{}` for any bot created without
   explicit settings — which is all of them, since nothing writes this yet.
4. **Read path** (file 6). `GET /widget/config` reads the dict, hands it to
   `WidgetSettings.model_validate` (file 3), and serves the validated result.
5. **Write path** (file 13 / Phase 4.5). The dashboard `PATCH`es a validated
   `WidgetSettings` back onto the row.

### Common gotchas

- **In-place mutation is not detected.** `bot.widget_settings["accent"] = "#fff"`
  will *not* be saved. SQLAlchemy tracks changes by identity, and the dict object
  is the same object it was before. Always reassign the whole dict:
  `bot.widget_settings = {**bot.widget_settings, "accent": "#fff"}`. This silently
  no-ops in dev and is one of the most common ORM bugs there is.
- **`{}` is falsy.** `if bot.widget_settings:` is `False` for a bot with default
  settings. Test `is None` if that is what you mean — though here it never is,
  because the column is `NOT NULL`.
- **Never trust a key straight off the row.** `bot.widget_settings["accent"]`
  raises `KeyError` on every bot created before the key existed. Everything goes
  through the Pydantic model, which supplies defaults.
- **This column is world-readable.** Whatever goes in it is served to anonymous
  visitors by `GET /widget/config`. It is the wrong home for anything an owner
  would not print on their own homepage — no API keys, no internal notes, no
  email addresses.

### Interview questions

**Q: When would you store structured data in a JSON column instead of normalised
columns, and what do you give up?**

A: When the data is written and read as a whole, never queried by its contents,
and the key set changes with the product — configuration blobs, feature flags,
denormalised snapshots. You give up three things: database-level validation (the
DB will store any shape, so a schema layer at the boundary becomes mandatory),
efficient filtering (you can index JSONB in Postgres with GIN, but it is not the
same as a btree on a typed column), and referential integrity (an id inside JSON
has no foreign key). The tell for "this should have been a real column" is the
first time someone needs a `WHERE` clause on it. Here nothing does — nobody will
ever search bots by accent colour — so the flexibility is free.

**Q: Why declare both `default` and `server_default` on the same column?**

A: They cover different writers. `default` is ORM-side and fires when SQLAlchemy
builds the `INSERT`; anything that bypasses the ORM — an Alembic migration
backfilling existing rows, a bulk `COPY`, a psql session, another service — never
sees it. `server_default` is real DDL, so the database itself supplies the value
for those writers. On a `NOT NULL` column with existing rows the `server_default`
is specifically what makes the migration applicable at all: without it,
`ALTER TABLE ... SET NOT NULL` fails on every pre-existing row.

---

## File 2 — `migrations/versions/0003_phase5_widget.py` (new)

### Purpose

Makes the column in file 1 actually exist in PostgreSQL. Without it the ORM
model and the real database disagree, and every query touching `chatbots` fails
with `UndefinedColumn` the moment the new code deploys.

### Analogy

The building permit for a room you have already drawn on the blueprint. The
drawing is the model; the permit is what lets the wall get built — and it has to
say what happens to the people already living in the house.

### Main pieces

| Piece | What it does | When it runs |
|---|---|---|
| `revision = "0003_phase5_widget"` | this migration's own id | read by Alembic at import |
| `down_revision = "0002_phase3_chat"` | points at its parent, forming a linked list | read by Alembic to order migrations |
| `upgrade()` | `ADD COLUMN widget_settings JSONB NOT NULL DEFAULT '{}'` | `alembic upgrade head` |
| `downgrade()` | `DROP COLUMN widget_settings` | `alembic downgrade -1` |

**New term — *migration*.** A versioned, ordered script that changes the
database's *structure* (not its data). Plain English: "the schema has a git
history too". We use Alembic because SQLAlchemy's `create_all()` only ever
creates missing tables — it cannot alter an existing one, so it is useless the
moment production has data. Hard rule 5 exists for exactly this.

### Why hand-written and not `--autogenerate`

`alembic revision --autogenerate` compares the ORM metadata against a **live**
database and writes the diff. It needs Postgres running, it happily emits
spurious `DROP`s when it misreads a type, and its output has to be reviewed line
by line anyway. For one column, reading the generated file costs more than
writing it. Autogenerate earns its keep on a twelve-table refactor, not here.
`alembic check` is then used the other way round — as a *test* that the
hand-written file and the model agree.

### Why `server_default` is load-bearing here specifically

`chatbots` already has rows. PostgreSQL rejects `ADD COLUMN ... NOT NULL`
outright on a non-empty table when there is nothing to put in the existing rows.
With a constant default it becomes one statement — and since PostgreSQL 11, a
cheap one: the default is recorded in the catalog and existing rows are **not**
rewritten. On PostgreSQL 10 and earlier the same statement rewrote every row
while holding an `ACCESS EXCLUSIVE` lock, which is why the "add nullable →
backfill → set not null" dance is still folklore. It is not needed here.

### Flow of the code

1. `alembic upgrade head` reads `alembic_version` in the DB → finds `0002…`.
2. Walks the `down_revision` chain forward → `0003…` is next.
3. Runs `upgrade()` inside a transaction.
4. Writes `0003_phase5_widget` into `alembic_version`, commits.
5. `alembic check` afterwards diffs `db/tables.py` against the live schema; a
   clean exit means the two agree.

### Common gotchas

- **Deploy order is migration first, code second.** New code against an old
  schema crashes on its first query; old code against a new schema ignores a
  column it has never heard of. Only one of those is survivable — which is what
  makes additive-with-a-default migrations shippable at any time.
- **A branched history is a real failure mode.** Two people each write a
  migration whose `down_revision` is `0002…`, and Alembic refuses to run with
  "multiple heads". The fix is `alembic merge`; the prevention is pulling before
  creating one.
- **`downgrade()` destroys data.** Dropping this column drops every customer's
  widget settings. It exists for a bad deploy in the first ten minutes, not as a
  routine operation.
- **This migration was NOT verified against a live Postgres** during the build —
  Docker was not running. `alembic upgrade head && alembic check` is the
  outstanding check.

### Interview questions

**Q: You need to add a `NOT NULL` column to a table with 50 million rows. What do
you actually do?**

A: With a constant default on PostgreSQL 11+, a plain
`ADD COLUMN ... NOT NULL DEFAULT x` is safe — catalog change, not a rewrite.
Without a constant default (the value must be computed per row) you split it: add
the column nullable, backfill in batches with pauses so replication does not fall
behind, add a `NOT VALID` check constraint, then `VALIDATE CONSTRAINT`, which
takes a weaker lock than `SET NOT NULL`. What you never do is one statement that
holds `ACCESS EXCLUSIVE` while touching every row — that is an outage, not a
migration.

**Q: Why does a migration need a `down_revision` — why not order by filename or
timestamp?**

A: Because ordering has to survive merges. A timestamp says when a file was
written, not what it was written *against*: two developers on separate branches
produce timestamps that interleave in an order neither tested. `down_revision`
records the real dependency — "this ran on top of that" — so Alembic can detect a
branch instead of silently picking one. Same reason git commits point at parents
rather than carrying a sequence number.

---

## File 3 — `app/core/widget.py` (new)

### Purpose

The typed shape of a schemaless column. It is the only thing standing between
`{"accent": 42}` sitting in JSONB and that value being interpolated into a
stylesheet on a customer's website — and it also owns `origin_allowed`, the
allowlist check the auth layer runs on every widget request.

### Analogy

The form at the passport office. The filing cabinet behind it (JSONB) will hold
any piece of paper you put in it; the form is what refuses the application with
the date in the wrong box. Note that the form is checked when the paper goes
*in* **and** when it comes back *out* — because somebody might have edited the
cabinet directly.

### Main pieces

| Piece | What it does | When it runs |
|---|---|---|
| `HexColor` | `Annotated[str, Field(pattern=...)]` — a reusable constrained type | every validation of `accent` |
| `WidgetSettings` | the seven public appearance fields, all defaulted | PATCH in, config out, auth read |
| `_clean_questions` | trims, drops blanks, caps each entry at 120 chars | validating `suggested_questions` |
| `_normalize_domains` | reduces whatever was typed to a bare lowercase hostname | validating `allowed_domains` |
| `parse_widget_settings` | column dict → validated object, **never raises** | every read of the column |
| `origin_allowed` | is this browser origin permitted? | inside `enforce_origin`, per request |

### Why this file lives in `core/` and not in `api/schemas.py`

This was a genuine mistake made and corrected during the build, and it is worth
recording. The model was first written in `api/schemas.py`, where every other
Pydantic model lives. Then `security/bot_key.py` needed `parse_widget_settings`
to read the allowlist — and a security module importing from the HTTP layer is a
dependency pointing the wrong way.

```
        api/  ──┐
                ├──►  core/          allowed
   security/  ──┘

   security/  ───►  api/             NOT allowed
```

The layer that decides *who you are* must not sit downstream of the layer that
formats JSON, because then an edit to a response model can change an
authorization outcome. `core/` is the shared floor both are allowed to stand on.
`api/schemas.py` re-exports the name so request models still read naturally;
`WidgetConfigOut`, which has no meaning outside HTTP, stayed in `api/`.

**New term — *layering* (the dependency rule).** Modules are stacked and imports
only ever point downward. Plain English: "the important stuff must not depend on
the cosmetic stuff". The realistic alternative is no rule at all, which works
until an import cycle or a security regression makes it everyone's problem at
once.

### The two rules every field obeys

1. **Everything is public.** `GET /widget/config` serves this to anonymous
   strangers. Nothing belongs here that an owner would not print on their own
   homepage.
2. **Everything is appearance.** Not one field changes what the model does, what
   it costs, or what it can see. `top_k`, `max_tokens`, `system_prompt` and
   provider choice deliberately live elsewhere — a knob rendered by a browser is
   a knob a browser can be made to lie about.

### Why normalisation happens at write time

People paste `https://Example.COM:443/pricing?utm=x` into a "domain" field. A raw
comparison against an `Origin` header matches none of the variants. Two places
could fix that: on write, or on every read.

Write-time wins three ways. It happens once per edit instead of once per request
on the hot path; the stored value is then canonical, so the request path compares
two already-lowercase hostnames and cannot get it subtly wrong; and the owner
sees in the dashboard exactly what will be matched, rather than a string that
looks right and behaves differently.

The `//` prefix trick in `_normalize_domains` is not decoration: `urlsplit` only
populates `.netloc` when a scheme is present, so `"example.com"` parses entirely
into `.path` and `.hostname` comes back empty.

### Why suffix matching is not the default

```python
host.endswith("acme.com")   # also matches notacme.com
```

`notacme.com` is a domain an attacker can simply buy. So equality is the rule and
a subdomain wildcard has to be asked for explicitly with `*.acme.com` — which
then matches `acme.com` and `app.acme.com`, but still not `notacme.com`, because
the check is `host.endswith(".acme.com")` **with the dot**.
`test_a_lookalike_domain_is_refused` is the test that keeps that dot there.

### Flow of the code

- **Write.** dashboard PATCH → `ChatbotUpdate.widget_settings` →
  `WidgetSettings` validators run → `model_dump()` → JSONB column.
- **Read.** row loaded → `parse_widget_settings(raw)` → `WidgetSettings` → either
  `WidgetConfigOut` (config endpoint) or `.allowed_domains` (`enforce_origin`).
- **Allowlist.** empty list? allow → unparseable origin? allow → hostname equals
  an entry, or matches a `*.` wildcard? allow → otherwise refuse.

### Common gotchas

- **`parse_widget_settings` deliberately never raises.** A row hand-edited in
  psql, or written by a version later rolled back, would otherwise produce a 500
  served to a stranger on a customer's website — caused by data only the customer
  can see and only we can fix. Falling back to defaults means the bot renders
  plainly instead of not at all.
- **An absent `Origin` is permitted, and that is not a bug.** The header is
  missing on server-side calls and curl, and arrives as the literal string
  `"null"` from a sandboxed iframe or a `file://` page. Rejecting on absence
  breaks the demo page and every integration test while stopping nobody —
  anything that can omit a header can equally forge one.
- **`extra="forbid"` turns a typo into a 422.** A silently-ignored `acccent` is a
  support ticket about a colour that "won't save".
- **`max_length` on a list means item count, not string length.** On
  `suggested_questions` it caps the list at four; the per-item cap is done in the
  validator.

### Interview questions

**Q: Is an origin allowlist a security control?**

A: It is a misuse limiter, not an authentication boundary, and the distinction
matters. `Origin` is stamped by the browser and a page cannot forge it, so the
allowlist genuinely stops a key copied out of one customer's HTML from working
when pasted into another website — the abuse that actually happens. But a
non-browser client controls every header it sends, so it can present an allowed
origin or omit it entirely. Anything that must hold against a determined attacker
cannot rest on it. The real bounds on a stolen public key here are the per-key
rate limit and the org's monthly message cap — and the code, tests and comments
all say so rather than implying more than the control delivers.

**Q: Why validate data you are reading out of your own database?**

A: Because "our own database" is not a trust boundary you get for free with a
schemaless column. JSONB stores any shape, so the guarantees are only as strong
as the last thing that wrote — which includes a psql session, a script, a
previous version of the app, and a rolled-back deploy. Validating on read costs
microseconds and converts "some row somewhere has a bad shape" from a 500 on a
customer's website into a bot that renders with defaults. General form: validate
at every boundary you do not control, and a schemaless column is a boundary.

---

## File 4 — `app/api/schemas.py` (edit)

### Purpose

Puts widget settings on the wire in both directions: `ChatbotUpdate` lets the
dashboard write them, `ChatbotOut` returns them, and the new `WidgetConfigOut`
defines exactly what a stranger's browser is told.

### Analogy

The customs declaration. Same goods in the crate, but what you write on the form
going out is not what you write coming in — and the form for the public
noticeboard lists less again.

### Main pieces

| Piece | What it does |
|---|---|
| re-import from `core.widget` | `WidgetSettings` keeps its natural name here |
| `ChatbotUpdate.widget_settings` | `WidgetSettings \| None = None` — optional, PATCH semantics |
| `ChatbotOut.widget_settings` | always a complete object, never a raw dict |
| `_coerce_widget_settings` | a `mode="before"` validator running `parse_widget_settings` |
| `WidgetConfigOut` | the seven public fields — `name` plus six appearance values |

### Why `WidgetConfigOut` is a separate model from `WidgetSettings`

They answer different questions. `WidgetSettings` is *what the owner stored*;
`WidgetConfigOut` is *what a visitor is told*. Returning the settings model
directly would have been fewer lines and would have coupled the two forever: the
first internal-only field ever added to settings — a note, a flag, an internal id
— would be published to every website on the internet by an edit made in a
different file. A separate model means adding a field to settings publishes
nothing until somebody deliberately adds it here too.

Note what is absent from `WidgetConfigOut`: no `public_key` (the caller already
sent it), no org id or name, no plan, no document count, no model or provider.
Each of those is a fact about a business, and the network tab is public.

### Why a `mode="before"` validator on the output model

The ORM attribute is a plain `dict` straight out of JSONB. Pydantic would
otherwise validate that dict field-by-field and raise on a malformed row — a 500,
inside a response. `mode="before"` runs first, hands the dict to
`parse_widget_settings`, and the never-raising fallback applies at the
serialisation edge too.

### Flow of the code

- **PATCH.** JSON body → `ChatbotUpdate` → nested `WidgetSettings` validated →
  handler (file 13) re-dumps it whole → column.
- **GET /api/bots.** row → `ChatbotOut` → `_coerce_widget_settings` → complete
  object in the JSON response.
- **GET /widget/config.** row → `parse_widget_settings` → handler builds a dict →
  `WidgetConfigOut` filters it to exactly seven keys.

### Common gotchas

- **`response_model` is a filter, not a suggestion.** The handler returns seven
  keys, but if it returned twenty FastAPI would drop the thirteen the model does
  not declare. That is the mechanism `test_config_publishes_nothing_operational`
  locks in, by asserting the exact key set.
- **`WidgetSettings | None = None` means three states, not two.** Absent (do not
  touch), `null` (explicitly cleared — rejected, since the column is not
  nullable), and an object. `exclude_unset` in the handler distinguishes the
  first from the rest.
- **Re-exporting a name does not move it.** `WidgetSettings` is defined in
  `core/widget.py`; importing it here is a convenience for readers, and editing
  it means editing `core/`.

### Interview questions

**Q: Why separate request and response models instead of one model per resource?**

A: Because the field sets genuinely differ, and every difference is a bug you
avoid by encoding it in a type. A create body must not accept `id`, `org_id` or
`created_at` — accepting them is how mass-assignment vulnerabilities happen. A
response must not include a password hash or an internal note. A PATCH body needs
every field optional, which a create body must not be. One shared model forces
all of that into runtime `if`s nobody tests. Three small models cost twenty lines
and make the wrong request unrepresentable.

**Q: What does `mode="before"` change about a Pydantic validator?**

A: It runs on the raw input *before* Pydantic coerces it to the declared type, so
it is the only place you can accept a shape the annotation does not describe —
here, a raw `dict` from the ORM where the field is declared as `WidgetSettings`.
An "after" validator runs on the already-coerced value, meaning the coercion
failure you were trying to handle has already raised. Rule of thumb: "before" for
shape-fixing, "after" for cross-field business rules.

---

## File 5 — `app/security/bot_key.py` (edit)

### Purpose

Turns the origin allowlist from stored data into an enforced rule, inside the
dependency every widget route already passes through — so it covers
`/widget/chat`, the endpoint that spends the customer's money, and not just the
cosmetic config endpoint.

### Analogy

The door policy at a venue where the ticket is printed in the newspaper. Everyone
can read the ticket, so the doorman also checks which entrance you walked up to.
It stops people using the ticket at the wrong venue; it does not stop someone
climbing the fence, and the venue knows that.

### Main pieces

| Piece | What it does | When it runs |
|---|---|---|
| `OriginNotAllowedError` | typed failure → 403 | when the allowlist refuses |
| `WIDGET_ORIGIN_HEADER` | the name `X-Widget-Origin` | referenced by CORS config and tests |
| `effective_origin(origin, widget_origin)` | picks which value is checked | every widget request |
| `enforce_origin(context, origin)` | reads settings, calls `origin_allowed`, raises | every widget request |
| `require_bot(...)` | resolves the key, enforces the origin, maps errors to HTTP | FastAPI dependency, router-level |

### The bug this file exists to fix — read this one carefully

The allowlist was implemented, tested, and **completely dead**, for a reason that
is not obvious:

> `frame.html` is served from the API's own origin. Every request the chat UI
> makes back to the API is therefore **same-origin** — and browsers send **no
> `Origin` header** on a same-origin request.

Checking `Origin` alone would never fire for the widget itself. It would fire
only for some other site's script calling our API cross-origin, which is not what
anyone deploys this for. The feature would have looked implemented in the code,
passed a test written against a synthetic `Origin` header, and protected nothing.

The fix: the frame forwards the origin it is embedded on in its own header,
`X-Widget-Origin`. Crucially it does **not** read that from `location` or from a
script attribute — it reads `event.origin` off the loader's `init` postMessage,
which the **browser** stamps and the embedding page's JavaScript cannot forge.
Inside a browser, using our loader, that value is trustworthy.

`effective_origin` prefers `X-Widget-Origin` because it names the page a visitor
is actually looking at. Two regression tests exist so this cannot quietly die
again: `test_the_widget_header_is_what_the_allowlist_actually_checks` and
`test_the_widget_header_wins_over_origin`.

**And the bypass, stated plainly:** somebody who writes their own client instead
of using our loader controls every header, and can send an allowed origin or none
at all. No function can close that — it is the nature of a credential published
in HTML.

### Why `enforce_origin` is a separate function, not a third argument

`resolve_bot_key(db, key)` takes **only** the key. That is the property that
makes widget tenancy safe: the entire scope is derived from a value the caller
cannot forge into pointing somewhere else, and `test_bot_key.py` asserts on the
signature to stop it growing parameters. Resolution answers *"whose bot is
this?"*; enforcement answers *"may this page use it?"*. Different questions, and
the first must not acquire the second's inputs.

### Why enforcement lives in the dependency, not in a handler

`require_bot` is attached at the **router** level. A route added to that router
next month is authenticated and origin-checked whether or not its author
remembered to ask. An allowlist enforced per-handler is an allowlist that is
missing from the handler somebody adds later — and it will be the one they were
in a hurry about.

### Flow of the code

1. Request arrives at any authenticated `/widget/*` route.
2. `require_bot` reads three headers: `X-Bot-Key`, `Origin`, `X-Widget-Origin`.
3. `resolve_bot_key` → one joined query → `BotContext(chatbot, organization, fp)`
   — or `MissingBotKeyError` / `UnknownBotKeyError` / `BotDisabledError`.
4. `effective_origin` picks `X-Widget-Origin` if present, else `Origin`.
5. `enforce_origin` parses the bot's settings and calls `origin_allowed`.
6. Typed exceptions map to HTTP: 401, 401, 403, 403.
7. `request.state.org_id` / `chatbot_id` are set so the access log is tagged.

### Common gotchas

- **`X-Widget-Origin` must be in the CORS `allow_headers` list** (file 7). A
  custom header on a cross-origin request triggers a preflight, and a header the
  server does not advertise is stripped before the real request is sent. Symptom:
  the allowlist appears to be ignored.
- **The 403 message names nothing.** The site being refused has just proven it is
  not one the owner listed; it learns the key is unusable here and nothing else
  about the bot. `test_a_refused_origin_does_not_confirm_the_key` locks that in.
- **A disabled bot is 403, not 401.** A 401 tells a widget "your credential is
  wrong", and a widget that believes that reloads. 403 says "correct credential,
  deliberately refused", which is the truth and stops the loop.
- **Keys are read from the DB on every request, uncached.** That is what makes
  rotation take effect on the next message rather than at the end of a TTL — a
  deliberate latency-for-revocation trade.

### Interview questions

**Q: Your API serves an HTML page that your own JavaScript then calls. Why does
the `Origin` header disappear, and what do you do about it?**

A: Browsers send `Origin` on cross-origin requests and on unsafe methods — a
same-origin fetch to your own host has no `Origin` at all. If the page is served
from the API's own domain, everything it does is same-origin, so any origin-based
check silently never fires. The fix is to have the page report the origin it is
*embedded* on, taken from a value the browser stamps rather than one script can
invent: `event.origin` on a `postMessage`, or `document.referrer` as a weaker
fallback. Then be explicit in the code that this is trustworthy only inside a
real browser running your real client.

**Q: When should authentication live in middleware, a router dependency, or the
handler?**

A: Middleware for things that must apply to literally everything and need no
per-route configuration — request ids, access logs, generic security headers.
Router dependencies for authentication, because the unit of "who may call this"
is naturally a group of routes, and attaching it there makes the default
*secure*: forgetting to add it to a new route is impossible, whereas forgetting a
decorator is a Tuesday. Handler-level only for a genuine per-route exception,
each one visible enough to argue about in review. The failure mode you are
designing against is not the route you wrote today; it is the route somebody adds
in six months.

---

## File 6 — `app/api/widget.py` (new)

### Purpose

The entire public surface of the product: four static files anyone can fetch, and
one config endpoint that answers only for the bot its key names. Without it the
snippet a customer pastes has nothing to download and the iframe has nothing to
render.

### Analogy

A vending machine bolted to the outside wall of the building. It has no lock,
because the whole point is that strangers use it — so instead you are careful
about what you put in it, and there is exactly one slot rather than a door into
the warehouse.

### Main pieces

| Piece | What it does | When it runs |
|---|---|---|
| `ASSET_DIR` | asset path resolved from `__file__`, not the CWD | import time |
| `_ASSETS` | filename → media type, declared not inferred | referenced per request |
| `_ASSET_CACHE_CONTROL` | `public, max-age=300` | on every asset response |
| `assets_router` | `/widget/loader.js`, `/frame.html`, `/frame.css`, `/frame.js` — **no auth** | `<script src>` and the iframe |
| `_asset(name)` | serves one *known* name from the fixed table | inside each asset route |
| `config_router` | `/widget/config` — `Depends(require_bot)` at router level | before every config request |
| `widget_config()` | builds the seven public fields, forces branding on free plans | per config request |

### Two routers, because two different things are being served

```
assets_router   GET /widget/loader.js, /frame.*     NO auth
config_router   GET /widget/config                  X-Bot-Key required
```

The split is not tidiness. `loader.js` is fetched by a `<script src=...>` tag,
and **a script tag cannot send a header** — there is no way to authenticate that
request, so pretending to would just mean the widget never loads. That is
acceptable because the file is byte-identical for every tenant and contains no
secret: the key comes from the customer's own HTML. `/widget/config` returns one
specific bot's configuration, so it authenticates like everything else.

### Why the assets are served by FastAPI rather than by the Next.js app

The widget has to reach this API anyway. Serving the files from the frontend
origin would mean a second deploy target for two files, version skew between the
loader and the API it calls, and one more origin in every customer's CSP. Served
from here, the loader derives the API base from its own `src` URL — so the
snippet a customer pastes **contains no hostname at all** and cannot go stale.

### Why explicit routes instead of `StaticFiles`

Four files, and each needs something a mount does not give:

- a **guaranteed** `Content-Type`. `mimetypes.guess_type` consults the Windows
  registry, where `.js` is frequently mapped to `text/plain` — and a browser will
  refuse to execute a script served as `text/plain`, with an error that says
  nothing about the real cause. A two-line table removes the whole class of bug.
- a deliberate cache policy;
- for `frame.html`, the guaranteed **absence** of a framing restriction;
- and no path-traversal surface. `_asset` takes a name from a fixed dict, never
  from the URL. A parameterised `/widget/{filename}` route on an unauthenticated
  endpoint is where `../../.env` gets tried first.

### Why the cache is five minutes and not a year

Long-lived immutable caching needs content-hashed filenames (`loader.a3f9.js`),
and the snippet customers paste has to keep working forever — so the URL cannot
carry a hash. Five minutes is the compromise: a busy customer's visitors are not
refetching the loader on every page view, and shipping a widget fix reaches real
sites within the hour rather than whenever browsers happen to evict it.

### Branding is decided here, not by the stored value

```python
show_branding = settings.show_branding
if context.organization.plan is PlanTier.FREE:
    show_branding = True
```

`show_branding` is a **plan entitlement**, not a preference. A free-tier org can
set it to `false` in its settings and this endpoint still returns `true`, because
the org row is the authority on what has been paid for. Same principle as every
limit in Phase 3: the client is told what to render, the server decides what it
is entitled to. `test_a_free_plan_cannot_switch_off_branding` is the guard.

### Flow of the code

```
customer's page   →  GET /widget/loader.js          (no auth, 5-min cache)
loader.js         →  creates iframe → GET /widget/frame.html
frame.html        →  GET /widget/frame.css, /widget/frame.js
frame.js          →  GET /widget/config   + X-Bot-Key + X-Widget-Origin
                       └─ require_bot: resolve key → enforce origin
                       └─ parse_widget_settings → plan check → WidgetConfigOut
frame.js          →  POST /widget/chat    (same headers, SSE response)
```

### Common gotchas

- **`GET /widget/config` takes no parameters at all.** Not a chatbot id, not an
  org id, not a query string. A `?chatbot_id=` honoured here would let one public
  key read every bot's configuration in the system;
  `test_config_takes_no_query_parameters` asserts unknown parameters are inert.
- **`frame.html` must never gain `X-Frame-Options`.** Being embedded on other
  people's websites is the entire product. A blanket security-header middleware
  added later would break every customer silently — which is why
  `test_the_frame_may_be_embedded_cross_origin` asserts the header's *absence*.
- **`include_in_schema=False` is presentation, not policy.** It keeps four file
  downloads out of the generated OpenAPI client; the routes are public either
  way.
- **Package data must be declared.** `pyproject.toml` needs
  `[tool.setuptools.package-data] "app.widget" = ["*.js", "*.css", "*.html"]`, or
  an installed wheel ships the Python and silently omits the widget. The
  `_asset` 500 with a logged path exists for exactly that failure.

### Interview questions

**Q: How do you authenticate a request that a `<script>` tag makes?**

A: You do not — a script tag sends no custom headers and you cannot make it. So
you design for it: the file it fetches is identical for every tenant, contains no
secret, and the credential is supplied by the page that embeds it. The
authentication happens on the *subsequent* calls that JavaScript makes, where you
control the headers. The general lesson is that "make this endpoint
authenticated" is sometimes not available, and the right response is to make the
endpoint worth nothing rather than to invent a check that a browser cannot
perform.

**Q: Why not just mount a static directory?**

A: A mount serves whatever ends up in the directory, guesses content types from
the host OS, and applies one cache policy to everything. For four
externally-embedded files that is three separate ways to be surprised: an editor
backup or a stray `.env` becoming world-readable, a `.js` served as `text/plain`
on Windows so browsers refuse to execute it, and no place to make `frame.html`
cacheable-but-framable while the loader is something else. Explicit routes are
about fifteen lines and every one of those decisions becomes visible in code that
a reviewer reads.

---

## File 7 — `app/main.py` (edit)

### Purpose

Wires the two widget routers into the app and adds `X-Widget-Origin` to the CORS
allowlist. Three lines, and without the third the origin allowlist silently does
nothing in a real browser.

### Analogy

The building directory in the lobby. The offices exist either way, but nobody
finds them until they are listed — and the list also says which deliveries the
front desk will accept.

### Main pieces

| Piece | What it does |
|---|---|
| `include_router(widget_assets_router)` | mounts the four unauthenticated file routes |
| `include_router(widget_config_router)` | mounts `/widget/config` behind `require_bot` |
| `"X-Widget-Origin"` in `allow_headers` | lets the browser actually send that header |

**New term — *CORS* (Cross-Origin Resource Sharing).** The browser rule that a
page on site A may not read a response from site B unless B says so in its
headers. Plain English: "the browser asks permission on your behalf before
handing the response to JavaScript". It is enforced by the browser, not by us —
which is why it protects users, not servers, and why curl ignores it entirely.

**New term — *preflight*.** For anything beyond a simple request — a custom
header like `X-Bot-Key`, or a JSON content type — the browser first sends an
`OPTIONS` request asking "may I send this?". If the answer does not list the
header, the browser **never sends the real request**. Alternative: only ever use
simple requests, which would mean no custom credential header at all.

### Why `X-Widget-Origin` has to be listed

The widget's own calls are same-origin, so they need no CORS at all. But the
header must still be advertised, because two other paths do cross origins: a
customer using their own client against our API, and the local demo page served
from `localhost:3000` hitting an API on `localhost:8000`. A header the server does
not advertise is stripped by the browser before the request goes out — and the
symptom is not an error, it is an allowlist that quietly never fires. That is the
same failure mode as file 5's bug, arriving from a different direction.

### Flow of the code

1. App starts; routers are included in order.
2. Route table now contains `/widget/loader.js`, `/frame.*`, `/config`, `/chat`.
3. A cross-origin browser call sends `OPTIONS` first; the CORS middleware answers
   with the allowed headers, including `X-Widget-Origin`.
4. The real request goes out with the header intact and reaches `require_bot`.

### Common gotchas

- **Router order matters when paths can collide.** These do not overlap with
  anything existing, but the general rule from `chatbots.py` applies: a path
  parameter registered before a literal path swallows it.
- **`allow_origins=["*"]` and `allow_credentials=True` are mutually exclusive**
  in the CORS spec, and browsers enforce it. Not an issue here because the widget
  authenticates with a header rather than a cookie — which is itself a reason to
  prefer a header credential for a widget.
- **CORS is not authorization.** It stops *other pages' JavaScript* from reading
  our responses. It stops no server, no script, and no curl.

### Interview questions

**Q: A `fetch` from your frontend fails with a CORS error but the same request
works in curl. What is happening?**

A: Nothing is wrong with the server's logic — CORS is enforced by the browser
only, so curl never sees it. Either the response lacks
`Access-Control-Allow-Origin` for the calling origin, or the request is
non-simple (custom header, JSON body) and the `OPTIONS` preflight was not
answered with the right `Access-Control-Allow-Headers` / `-Methods`. The tell is
in the network tab: if you see an `OPTIONS` that failed, it is a preflight
problem; if you see the real request succeed with a 200 that JavaScript still
cannot read, it is a missing `Allow-Origin` on the response.

---

## File 8 — `app/widget/loader.js` (new)

### Purpose

The file behind the one line a customer pastes into their website. It draws a
launcher button, owns an iframe, and relays four kinds of message — and it has to
do that on a page we have never seen, next to CSS we cannot predict, possibly
alongside three other vendors' widgets.

### Analogy

A concession stand you install inside somebody else's shop. It brings its own
counter, its own lighting and its own signage, plugs into one socket, and touches
nothing else in the building — because if it trips the shop's breaker, the shop
removes it.

### Main pieces

| Piece | What it does | When it runs |
|---|---|---|
| the IIFE + `__ragsaasWidgetLoaded` guard | one scope, no globals, no double launcher | immediately, once |
| `document.currentScript` | finds our own `<script>` tag to read `data-bot-key` | synchronously at top level |
| `apiBase` derivation | `src.replace(/\/widget\/loader\.js.../, "")` | immediately |
| `attachShadow` + `:host { all: initial }` | isolates the launcher from host CSS | immediately |
| the iframe (`sandbox=...`) | loads `frame.html`, isolates the chat UI | immediately, `loading="lazy"` |
| `setOpen(next)` | toggles the panel, moves focus, posts `open` | on click / Escape / `close` message |
| the `message` listener | validates and handles `ready` / `config` / `close` | whenever the frame posts |
| `post(message)` | posts to the frame, targeted at `apiOrigin` | on `ready` and on open |
| the 10s `frameReady` check | one console warning if the frame never loaded | 10 seconds after load |

### The three problems this file solves

**1. Where is the API?** The snippet contains no hostname. The script reads its
own `src` and derives the base from it, so a customer who pastes the staging URL
gets staging, and one who never touches the tag again keeps working when we move
domains. A hardcoded URL in the snippet is a URL that goes stale on ten thousand
websites at once.

**2. The host page's CSS.** A site with `button { width: 100% }` — and plenty have
exactly that — would stretch our launcher across the page.

**New concept — *Shadow DOM*.** A separate, encapsulated DOM subtree attached to
an element. Selectors in the host page's stylesheet cannot reach inside it, and
selectors inside cannot reach out. Plain English: "a private DOM with a wall
around it". We use it for the launcher because a floating button must overlap the
host page — which an iframe cannot do — while still being immune to the host's
CSS. The alternative, ultra-specific class names plus `!important` on every
property, loses to any host rule that is also `!important`, and there is no upper
bound on that arms race.

Note `:host { all: initial }` specifically: a shadow root blocks *selectors*, but
**inherited** properties (font, colour, line-height) still flow in from the host.
Without that one line, a page with `body { font-family: Papyrus }` restyles our
launcher.

**3. The host page's JavaScript.** Everything is inside one IIFE, nothing is
written to `window` except the one boolean guard, and a duplicate include is
detected and ignored. Customers paste the snippet into a header template *and* a
footer template more often than you would think; two launchers is a bug report,
one flag is the fix.

### Shadow DOM for the launcher, iframe for the chat — why both

Two boundaries because there are two different problems:

| | Shadow DOM | iframe |
|---|---|---|
| Blocks host CSS selectors | yes | yes |
| Blocks inherited CSS | with `all: initial` | inherently |
| Separate JS globals | **no** | yes |
| Separate origin / document | no | yes |
| Can overlap the host page | yes | no (it is a box in the layout) |

A floating button has to overlap, so it cannot be an iframe. A whole chat app
wants its own document, cascade and globals, so it should not be a shadow root.
Using each where it fits is the entire structure of this widget.

### The postMessage protocol

```
frame  → loader    ready | close | config
loader → frame     init  | open
```

Deliberately tiny. Every message crossing this boundary has to be validated, and
the widest attack surface a widget has is a parent that trusts whatever arrives
on `window.onmessage`.

**New concept — *`postMessage`*.** The only sanctioned way two documents on
different origins can talk. The sender names a target origin; the receiver gets
an `event.origin` **stamped by the browser**, which no script can forge. That
browser-stamped value is what makes the whole `X-Widget-Origin` mechanism in file
5 trustworthy.

Two checks on every inbound message, and both are required:

```js
if (event.origin !== apiOrigin) return;          // not from our API's origin
if (event.source !== frame.contentWindow) return; // not from OUR frame
```

The origin check alone would accept a message from any *other* iframe on the page
served from our domain. The source check alone would accept a message from our
frame after it navigated somewhere else. Together they mean: this came from the
document we put in the frame we created.

And outbound is targeted at `apiOrigin`, never `"*"` — a wildcard target would
deliver the bot key to whatever document happened to occupy the frame if its
navigation were ever redirected.

Even so, the `config` message is **re-validated** on arrival: `position` is
compared against a known set and `accent` must match a hex pattern before it
reaches a stylesheet. The frame is ours, but "the sender is trusted" and "the
value is well-formed" are different claims.

### Accessibility and performance decisions worth naming

- `aria-haspopup="dialog"` and `aria-expanded` on the launcher, kept in sync in
  `setOpen`.
- A provisional label (`"Chat"`) set immediately, so the button is never unnamed
  in the moment before config arrives. An icon-only button with no accessible
  name is invisible to a screen reader.
- **Focus follows the interaction in both directions** — into the frame on open,
  back to the launcher on close. Opening a dialog and leaving focus on the button
  behind it is the single most common accessibility failure in widgets of this
  kind.
- `:focus-visible` outline, so keyboard users can see where they are without
  mouse users getting a ring on click.
- Only `transform` and `opacity` are animated. Animating `width` or `box-shadow`
  forces layout or paint every frame, on a page whose performance budget belongs
  to somebody else.
- `visibility` + `pointer-events` rather than `display: none`, so the transition
  has something to animate and the invisible panel cannot swallow clicks meant
  for the customer's own page.
- `@media (prefers-reduced-motion: reduce)` turns all of it off.
- Under 480px the panel goes full-screen; a 400px floating card on a 360px
  viewport has its edges off the screen.

### Flow of the code

1. Script executes → guard, read `data-bot-key`, derive `apiBase`/`apiOrigin`.
2. Build host `div`, attach shadow root, inject style + markup, set a temporary
   label.
3. Create the iframe pointing at `/widget/frame.html`, append it to the panel.
4. Append the host to `document.body` (or wait for `DOMContentLoaded`).
5. Frame posts `ready` → loader posts `init { botKey, apiBase }`.
6. Frame fetches config → posts `config` → loader re-validates and applies
   accent, position, launcher label.
7. Click → `setOpen(true)` → panel animates in, `open` is posted, focus moves.
8. Escape in the parent, or a `close` message from the frame → `setOpen(false)`.

### Common gotchas

- **`document.currentScript` is `null` inside any callback.** It is only defined
  while the script is executing, so it must be read synchronously at top level.
  The `querySelector` fallback covers a bundler that re-executes the file without
  a script element of its own.
- **`z-index: 2147483000` is not superstition.** It is just under the 32-bit
  signed maximum, leaving room above for a host page's own modal. Widgets that
  use the actual maximum are the ones that cover a customer's cookie banner.
- **A keydown inside the iframe does not bubble to the parent.** Escape has to be
  relayed as a `close` message, or Escape works everywhere on the page except
  inside the chat — which is exactly where a user will press it.
- **`allow-same-origin` in the sandbox is required, and does not weaken the host
  page.** Without it the frame gets an *opaque* origin, which cannot use
  `sessionStorage` and cannot make credentialed requests to its own API. It grants
  nothing over the parent: that boundary is the parent's origin, which differs
  from ours regardless of sandboxing.
- **The loader never sees a question, an answer, or a conversation id.** All of
  that lives in the iframe. Keeping the code that runs inside a customer's page
  this small is what keeps it auditable in one sitting.

### Interview questions

**Q: You need to embed a third-party widget on customers' websites. Shadow DOM or
iframe?**

A: Both, for different parts. An iframe is the stronger boundary — separate
document, cascade, globals and origin — so anything substantial belongs in one.
But an iframe is a box in the host's layout: it cannot be a floating button that
overlaps the page, and sizing it to its content requires postMessage plumbing.
So the launcher, which must overlap, is a shadow root with `:host { all:
initial }` to stop inherited CSS leaking in, and the chat UI, which wants to be a
normal app, is an iframe. What you never do is inject bare DOM into the host page
and hope your class names are specific enough — that is a loss against any host
rule marked `!important`, and there is no upper bound on the arms race.

**Q: What has to be checked on a `postMessage` handler, and why is checking the
origin not enough?**

A: Check `event.origin` against an exact expected string (never
`indexOf`/`startsWith` — `evil-example.com.attacker.net` passes both), check
`event.source` is the specific window you created, and validate the payload's
shape before using it. Origin alone is insufficient because any other frame
served from that same origin — including one an attacker got embedded on the page
by other means — passes it. And when *sending*, always name a target origin
instead of `"*"`, or the message is delivered to whatever document occupies the
frame, which may not be the one you put there.

---

## File 9 — `app/widget/frame.html` (new)

### Purpose

The document loaded inside the iframe: nine elements, no content, and no bot key.
It is the skeleton the chat UI hangs on, and the reason the chat can be written
like a normal small app.

### Analogy

An empty shop unit with the fittings already installed — counter, sign bracket,
lighting rails. It ships with no stock and no name over the door; those arrive
after the handshake.

### Main pieces

| Element | Why it is that element |
|---|---|
| `.shell[role="dialog"][aria-labelledby="bot-name"]` | it *is* a dialog from the host page's point of view; labelled by the heading so a screen reader announces the bot's name, not "dialog" |
| `<h1 id="bot-name">` | exactly one `h1` in this document — it is its own page |
| `#status` | "Connecting…" → "Online" → "Typing…" |
| `#close` icon button | `aria-label="Close chat"`, glyph `aria-hidden` |
| `<main id="log" role="log" aria-live="polite" aria-relevant="additions text" tabindex="0">` | the streaming answer region |
| `#suggestions` | starter chips, `hidden` until config arrives |
| `<textarea id="question" maxlength="4000">` | with a real `<label class="sr-only">` |
| `#branding` | the "Powered by" footer, `hidden` unless the server says otherwise |

### `aria-live` is the whole accessibility story of a streaming chat

**New term — *live region*.** An element a screen reader watches, announcing
changes to it without the user having to move focus there. Plain English: "tell
me when this box changes, even though I'm not looking at it". Without one, answers
arrive with no focus change at all and a screen-reader user is simply never told
the reply exists. The alternative — moving focus to each new message — steals the
cursor from someone mid-sentence, which is worse.

Three details matter:

- **`polite`, not `assertive`.** Assertive interrupts whatever is currently being
  read. A bot answering a question the user asked is not an emergency.
- **The region is the LOG, not each bubble.** Announcements happen when content is
  added to an *existing* live region, so the region must be in the DOM before the
  first token arrives. Adding a bubble that is itself a live region announces
  nothing.
- **`aria-relevant="additions text"`** covers both cases the widget produces: new
  message nodes, and text appended to the node that is already streaming.

### Why no content and no bot key in this page

The page waits for an `init` message from the loader. That is what keeps the key
out of this URL — and therefore out of our own access logs, out of any proxy's
logs, and out of the browser history of every visitor to every customer's site.
A `?key=pk_...` query parameter would have been simpler and would have leaked the
credential into four places nobody thinks about.

### Flow of the code

1. Iframe loads the document; `frame.css` is a blocking stylesheet, `frame.js` is
   `defer`red.
2. Composer starts disabled (set by `frame.js`); status reads "Connecting…".
3. `frame.js` posts `ready`; loader replies `init`.
4. Config lands → `document.title` and `#bot-name` are set, greeting is appended
   to `#log`, chips are rendered, composer is enabled, status becomes "Online".

### Common gotchas

- **A placeholder is not a label.** It disappears the moment you type, and screen
  readers treat it inconsistently. Hence the real `<label class="sr-only">`.
- **`aria-modal="false"` is deliberate.** The panel does not trap focus, because
  trapping focus inside an iframe on somebody else's page would make the rest of
  their site unreachable by keyboard.
- **`<textarea>`, not `<input>`.** Questions wrap; a single-line input hides the
  beginning of anything longer than the box.
- **`viewport-fit=cover`** so the composer clears the home indicator on notched
  phones, where the panel is full-screen.
- **`noindex`** because this page exists only inside someone else's iframe and
  should never appear in a search result.

### Interview questions

**Q: A chat message streams in token by token. How does a screen-reader user know
about it?**

A: The container has to be a live region — `aria-live="polite"` — and it has to
exist in the DOM before the content arrives, because the announcement is triggered
by a mutation inside an existing region. `polite` queues behind whatever is being
read rather than interrupting; `assertive` is for genuine alerts, which is why
errors in this widget get `role="alert"` and answers do not. The trap is
per-message live regions: adding a node that is itself `aria-live` announces
nothing, because the region did not change — it appeared.

---

## File 10 — `app/widget/frame.css` (new)

### Purpose

Makes the iframe look like a product rather than a form, in about 400 lines of
plain CSS with no build step and no framework — because this stylesheet is
downloaded on every page view of every customer's site.

### Analogy

The interior of the concession stand. It is inside somebody else's shop, so it
brings its own paint and its own lighting, and it uses exactly one colour of the
host brand so it reads as *theirs* without clashing with anything.

### Main pieces

| Piece | What it does |
|---|---|
| `:root` custom properties | `--accent`, `--bg`, `--ink`, `--line`, `--radius`, `--speed` |
| `@media (prefers-color-scheme: dark)` | overrides five greys; `--accent` is untouched |
| `.sr-only` | visible to screen readers, invisible on screen |
| `.header` / `.log` / `.suggestions` / `.composer` / `.branding` | the five bands of the layout |
| `.msg.user` / `.msg.bot` / `.msg.error` | the three bubble styles |
| `.dots` | the typing indicator, animated only if motion is allowed |
| `:focus-visible` rules | a visible ring on every interactive element |

### Why plain CSS and not Tailwind

The dashboard's Tailwind/shadcn stack stops at the iframe boundary — different
document, different constraints, different right answer. Shipping a framework
here would mean shipping tens of kilobytes into every page view of every
customer's site for a UI with nine elements in it. There is also nothing to
share: the iframe cannot reuse the dashboard's stylesheet across origins anyway.

### Why exactly one customer colour

`--accent` is the customer's; everything else is greyscale. The reason is
robustness, not taste: a customer will eventually pick a pale yellow, and a
design where only the send button and the user's own bubbles carry that colour
stays legible. A design that themed the whole surface would not.

`--accent` is set at runtime by `frame.js` from the server's config. Because the
server constrains it to a hex pattern (file 3), the only thing that can ever be
interpolated into this stylesheet is a colour.

### Dark mode follows the visitor, not the site

We cannot read the host page's theme from inside a cross-origin iframe — that is
the isolation working as designed. Guessing is worse than being consistent: a
widget that matches the visitor's OS is a deliberate choice people recognise,
while one that mismatches the page it sits on looks broken either way.

### Accessibility rules encoded here

- WCAG 2.2 AA contrast in both themes, which is why the ink/muted greys are
  chosen values rather than convenient ones.
- Every interactive element gets a `:focus-visible` ring — keyboard users see
  where they are, mouse users do not get a ring on click.
- Tap targets meet the 44px minimum in the composer and the close button.
- `@media (prefers-reduced-motion: reduce)` stops the typing dots and the
  transitions. The motion budget is the user's to set, not ours.

**New term — *WCAG 2.2 AA*.** The accessibility standard most organisations are
held to; "AA" is the middle conformance level and the practical bar. Plain
English: "text must be readable, everything must be reachable by keyboard, and
nothing may depend on colour alone". It is the right level here because AAA
demands contrast ratios that eliminate most brand palettes, and A leaves out
contrast almost entirely.

### Flow of the code

CSS has no execution order in the procedural sense; the cascade order that
matters is:

1. `:root` custom properties define the palette.
2. The dark-mode media query overrides five of them.
3. `frame.js` sets `--accent` inline on `documentElement`, which beats both,
   because an inline custom property on the root wins over a stylesheet rule.
4. Component rules read the properties via `var()`, so the whole UI recolours
   from one assignment.

### Common gotchas

- **`border-radius: inherit` on `body`.** The panel's rounded corners live in the
  *parent* document; without this the iframe's own background squares them off at
  the corners.
- **`.sr-only` must not be `display: none`.** That removes it from the
  accessibility tree too, which defeats the point. The clip/1px technique is
  what keeps it announced.
- **A custom property set inline on `:root` beats a media query.** That is what
  makes the runtime accent apply, and it is also why the dark palette must not
  try to override `--accent`.
- **Nothing in this file may assume a width.** The panel is 400px on desktop and
  full-screen under 480px, and the same stylesheet serves both.

### Interview question

**Q: How do you theme a component at runtime without generating a stylesheet per
customer?**

A: CSS custom properties. Ship one static stylesheet that reads `var(--accent)`
everywhere the brand colour appears, then set that one property inline on the
root element from configuration at runtime. It is a single assignment, it
cascades to every rule that uses it, it is cacheable because the stylesheet never
changes, and it degrades safely because `var()` takes a fallback. The alternative
— generating per-tenant CSS — defeats caching, multiplies the deploy surface, and
means a broken value produces a broken *file* rather than one wrong colour. The
one thing you must do is validate the injected value server-side, because it is
being interpolated into a stylesheet.

---

## File 11 — `app/widget/frame.js` (new)

### Purpose

The chat client. Its job in one line: turn `POST /widget/chat` — an SSE stream of
tokens — into a conversation a stranger can use without instructions.

### Analogy

A telephone operator taking dictation. The line delivers the message a syllable
at a time; the operator writes them onto the page as they arrive, knows what to do
when the line drops, and never repeats anything the caller did not actually say.

### Main pieces

| Piece | What it does | When it runs |
|---|---|---|
| the `message` listener | receives `init`, captures `parentOrigin`, starts the app | once, after `ready` |
| `window.parent.postMessage({type:"ready"}, "*")` | announces the frame is alive | at script end |
| `headers(extra)` | builds `X-Bot-Key` + `X-Widget-Origin` | every request |
| `loadConfig()` / `applyConfig()` | fetches config, paints the UI, relays to the loader | once, after `init` |
| `ask(question)` | the whole send path: bubble, pending dots, stream, finish | on submit / Enter / chip |
| `stream(...)` | POSTs and branches on `response.ok` | per question |
| `readStream(...)` | pumps the `ReadableStream`, splits on blank lines | per streamed answer |
| `handleFrame(...)` | parses one SSE frame, dispatches meta/token/done/error | per frame |
| `httpErrorMessage` / `streamErrorMessage` | visitor-facing copy, never a status code | on failure |
| `autoGrow()` | grows the textarea to a 120px cap | on input |
| `uuid()` | idempotency key, with a non-crypto fallback | per question |

### Why `fetch` and not `EventSource`

**New term — *SSE* (Server-Sent Events).** A one-way stream of text events over
an ordinary HTTP response: the server keeps the connection open and writes named
frames as they become available. Plain English: "the server keeps talking after
the response starts". It is the right tool for token streaming because it is one
direction, works over plain HTTP/2, and needs no protocol upgrade — the
alternative, WebSockets, is bidirectional and stateful and buys nothing when only
the server has anything to say.

`EventSource` is the browser's built-in SSE client, and it cannot be used here for
two independent reasons: it only issues **GET** requests (our question is a POST
body) and it **cannot set headers** (our credential is `X-Bot-Key`). Neither is
configurable. So the stream is read from `fetch` with a `ReadableStream` reader
and the frames are parsed by hand:

```
event: token          ← the frame name
data: {"text":"Hi"}   ← one JSON payload
                      ← a BLANK LINE terminates the frame
```

The blank line is the delimiter — which is why the server JSON-encodes every
payload. A raw answer fragment containing a blank line would otherwise split one
token into two frames.

```js
var frames = buffer.split("\n\n");
buffer = frames.pop();          // the tail is a PARTIAL frame; keep it
frames.forEach(handleFrame);
```

That `pop()` is the load-bearing line of the parser. Network chunks do not align
with frame boundaries, so whatever follows the last blank line is incomplete and
must wait for the next chunk.

`decoder.decode(value, { stream: true })` matters for the same reason one level
down: a multi-byte character can be split across two chunks, and decoding each
chunk independently turns "é" into two replacement characters at the seam.

### The rule that keeps this safe

**Every string that came from the network is written with `textContent`, never
`innerHTML`.** Answers are LLM output built from documents a customer uploaded;
treating that as markup means any document containing a `<script>` tag could run
code on every site embedding that bot. There is deliberately no markdown renderer
here — adding one means adding a sanitiser, and that is a decision with its own
tests, not a convenience.

### Where `parentOrigin` comes from, and why it is not `document.referrer`

```js
parentOrigin = event.origin;   // stamped by the BROWSER on the init message
```

It is not read from `location`, not from a script attribute, not from
`document.referrer` (which is truncatable by a referrer policy and absent
entirely under some of them). `event.origin` is stamped by the browser and cannot
be forged by the embedding page's JavaScript, and it is what the server's
allowlist is checked against via `X-Widget-Origin`. This is the client half of
file 5's fix.

### The idempotency key

**New term — *idempotency key*.** A caller-generated id attached to a request so
the server can recognise a retry of the *same* operation and return the original
result instead of performing it twice. Plain English: "this is the same question,
not a new one". Generated per question here and reused if the request is retried,
so a dropped connection does not bill the customer twice for one answer. The
alternative — server-side deduplication on content hashing — would wrongly
collapse a visitor genuinely asking the same question again.

### The composer is disabled twice, for two different reasons

- **Before config loads.** Typing into a composer that has nowhere to send the
  message is worse than a moment of greyed-out input: the visitor writes a
  paragraph and loses it.
- **While streaming.** Without it a visitor can send three questions in two
  seconds, spend three messages of their host's monthly quota, and receive three
  interleaved answers.

### Error copy is written for a stranger

Every message is for a visitor on someone else's website who does not know what a
rate limit is and cannot fix anything. It says what happened and what to do —
never a status code, never a stack trace, never anything describing our
infrastructure. A 429 becomes "You're sending messages a little too quickly";
401/403 becomes "This chat widget is not available on this site".

### Flow of the code

```
script runs → composer disabled → post ready ─────────────► loader
loader ──► init { botKey, apiBase } ──► capture parentOrigin
                                       └─► GET /widget/config
                                            ├─ ok  → applyConfig → post config → loader
                                            └─ err → "Unavailable", composer stays disabled

user submits ──► ask()
   ├─ render user bubble, hide chips, setBusy(true)
   ├─ addPending() → animated dots
   ├─ POST /widget/chat  { question, client_message_id, conversation_id? }
   │    ├─ !ok  → read JSON → httpErrorMessage → onError
   │    └─ ok   → readStream → handleFrame per frame
   │               meta  → remember conversation_id
   │               token → replace dots on first, append text, scroll
   │               done  → citations, finish
   │               error → streamErrorMessage → finish
   └─ finish(): setBusy(false), status "Online", focus back to input
```

### Common gotchas

- **`autoGrow` must reset the height first.** `input.style.height = "auto"`
  before reading `scrollHeight`, or the textarea can only ever grow —
  `scrollHeight` never reports less than the current height.
- **`isComposing` on the Enter handler.** Pressing Enter to select a Japanese or
  Chinese IME candidate must not send the half-finished message.
- **`conversation_id` is omitted, not sent as `null`, on the first message.** The
  server starts a new thread for an unknown id, but an explicit `null` fails
  validation.
- **A truncated frame is skipped, not thrown.** `JSON.parse` inside a `try` that
  returns on failure — one malformed frame must not kill a stream that is still
  delivering.
- **`ready` is posted to `"*"` and that is the one safe wildcard here.** At that
  instant we do not know the parent's origin — that is precisely what the reply
  tells us — and the message is a three-letter string with no payload. Every
  subsequent post is targeted.
- **`crypto.randomUUID` is unavailable on non-HTTPS origins and older Safari.**
  Hence the fallback, which does not need to be cryptographically strong: this is
  an idempotency key scoped to one conversation, not a credential.

### Interview questions

**Q: Why parse SSE by hand instead of using `EventSource`?**

A: `EventSource` cannot do two things this needs: it only issues GET, and it
cannot set request headers. Our question is a POST body and our credential is a
custom header, so both are disqualifying and neither is configurable. Reading the
response body as a `ReadableStream` and splitting on the blank-line delimiter is
about fifteen lines. What you give up is `EventSource`'s automatic reconnection
and `Last-Event-ID` replay — which is fine here because a dropped stream is
retried explicitly with an idempotency key, and that gives better semantics than
a blind reconnect anyway.

**Q: A user's question and the model's answer both end up in the DOM. What is the
XSS risk and how do you close it?**

A: The answer is the dangerous one. It is model output grounded in documents the
customer uploaded, so a document containing markup is effectively untrusted input
that reaches the DOM of every site embedding that bot. The fix is to write every
network-derived string with `textContent`, never `innerHTML` — that makes markup
render as visible text rather than as elements. The moment you want markdown or
citation links, you have accepted a sanitiser (DOMPurify or equivalent) with an
allowlist and its own tests, which is a real decision and not a convenience. The
same rule covers config values: the accent colour is validated against a hex
pattern server-side *and* re-checked in the loader before it reaches a
stylesheet.

---

## File 12 — `backend/tests/test_widget.py` (new)

### Purpose

The proof that the widget's boundaries hold. Written **before** the
implementation, per hard rule 4 — the isolation, the auth, the plan entitlement
and the allowlist are all security-critical, and a test written afterwards tests
what the code does rather than what it should do.

### Analogy

The building inspection checklist, written before the wall goes up. The point is
not to admire the wall; it is to check the specific things that would let someone
through it.

### The nine sections, and what each one exists to catch

| § | Section | The bug it exists to catch |
|---|---|---|
| 1 | Settings validation | a malformed JSONB row reaching a customer's website |
| 2 | The origin allowlist | `notexample.com` matching `example.com` |
| 3 | `/widget/config` auth | a missing, unknown, or disabled key being served |
| 4 | `/widget/config` scope | one key reading another tenant's bot |
| 5 | What must NOT be in the response | an operational field leaking into a public payload |
| 6 | Origin enforcement | the allowlist covering config but not `/widget/chat` |
| 7 | Free-plan branding | a free org switching off the footer client-side |
| 8 | Writing settings back | a partial PATCH wiping the rest of the blob |
| 9 | The static assets | the loader requiring auth, or `frame.html` gaining `X-Frame-Options` |

### The tests worth knowing by name

- **`test_a_lookalike_domain_is_refused`** — `notexample.com` against an allowlist
  of `example.com`. This is the single test that keeps `endswith` from creeping
  back in.
- **`test_the_widget_header_is_what_the_allowlist_actually_checks`** and
  **`test_the_widget_header_wins_over_origin`** — the regression pair for file
  5's dead-allowlist bug. Without them the feature can silently stop working
  again and every other test still passes.
- **`test_config_publishes_nothing_operational`** — asserts the **exact** key set
  of the response, not a subset. A subset assertion passes when a new field
  leaks; an exact one fails, which is the entire point.
- **`test_a_refused_origin_does_not_confirm_the_key`** — a refused site must not
  learn whether the key was real.
- **`test_a_free_plan_cannot_switch_off_branding`** — the stored value says
  `false`, the response says `true`.
- **`test_a_partial_update_still_stores_a_complete_object`** — the
  `exclude_unset` trap in file 13.
- **`test_the_frame_may_be_embedded_cross_origin`** — asserts the **absence** of
  `X-Frame-Options`. An unusual shape for a test, and the right one: the failure
  it prevents is a well-meaning security-headers middleware added six months from
  now that breaks every customer at once.

### Why an exact-key assertion instead of "these fields are present"

A presence assertion answers "does the client get what it needs?". This endpoint's
risk is the other direction: "does the client get more than it should?". Only an
exact set catches a field that arrives by accident — someone widening
`WidgetConfigOut`, or a handler returning the ORM object directly. It is
deliberately annoying to change, because changing what a public endpoint publishes
should require a moment's thought.

### Flow of a typical test

1. `db` fixture builds the schema in SQLite in-memory (no Docker).
2. Seed an org, a chatbot with a known `public_key`, and settings.
3. `widget_client` — a `TestClient` with the DB dependency overridden.
4. Call the endpoint with specific headers.
5. Assert status **and** body — never just the status: a 200 with the wrong body
   is the failure mode that matters here.

### Common gotchas

- **A test that only asserts a status code proves very little.** Every leak in
  section 5 would return 200.
- **Two tenants, not one, in every scope test.** A single-tenant test cannot
  distinguish "filtered correctly" from "there was only ever one row".
- **`TestClient` sends no `Origin` header of its own.** Both the header cases have
  to be set explicitly, which is exactly why the dead-allowlist bug could have
  survived a naive test.
- **Tests were written first and the implementation moved to fit them.**
  `resolve_bot_key`'s two-argument signature survived because `test_bot_key.py`
  asserts on it — the test is what kept the origin check out of the resolver.

### Interview questions

**Q: What does "write the tests first" actually buy on security-critical code?**

A: It forces you to state the property before you know how you will implement it,
which is the only time you can state it honestly. A test written afterwards
tends to assert the behaviour of the code in front of you, including its bugs —
and it will happily pass against a check that is in the wrong place, or one that
covers the cosmetic endpoint but not the expensive one. Writing them first also
makes the *absence* tests natural: "this response must not contain X", "this
header must not be present". Those are the assertions nobody thinks to add once
the feature works.

**Q: How do you test multi-tenant isolation properly?**

A: Always seed at least two tenants and assert on both directions — tenant A sees
only A's rows, and tenant B's identifier used with A's credential returns 404, not
403. One tenant in the fixture makes "correctly filtered" and "there was only one
row" indistinguishable, and a test that cannot tell those apart passes against
code with no filter at all. Then test the boundary at the level the filter lives:
if scope is derived from a credential, prove that supplying an explicit id in the
request does not override it.

---

## File 13 — `app/api/chatbots.py` (edit): the PATCH write path

### Purpose

Three lines in `update_chatbot` that stop a partial settings update from wiping
the settings it did not mention. This is the file where the phase's second real
bug was found.

### Analogy

Updating one line of an address on a form. If the clerk copies out only the line
you changed and files that as the whole address, your street is now blank —
correct for the field you touched, catastrophic for the record.

### The bug

`exclude_unset=True` is what makes PATCH semantics correct at the top level: it
distinguishes "the client did not mention `system_prompt`" from "the client sent
`system_prompt: null` to clear it". But it **propagates into nested models**.

```python
payload = ChatbotUpdate(widget_settings={"accent": "#fff"})
payload.model_dump(exclude_unset=True)
# → {'widget_settings': {'accent': '#fff'}}      ← only the one key
```

That dict then lands in the JSONB column *as the whole object*, silently dropping
the greeting, the launcher label, the suggested questions and — the one that
matters — the **allowed-domains allowlist**. A customer editing their accent
colour would have quietly disabled their own origin restriction.

Why it is easy to miss: `widget_settings` is one column read and written whole,
so it is the only field on this model where partial-update semantics are *wrong*
one level down. Every other field is a scalar, where `exclude_unset` behaves
exactly as intended.

### The fix

```python
changes = payload.model_dump(exclude_unset=True)

if payload.widget_settings is not None:
    changes["widget_settings"] = payload.widget_settings.model_dump()

for field, value in changes.items():
    setattr(chatbot, field, value)
```

Re-dumping the **validated model** puts every field back, defaults included, so
what lands in the column is always a complete object. `test_a_partial_update_
still_stores_a_complete_object` is the regression guard.

### The design consequence, which is the interesting part

This makes `widget_settings` a **replace**, not a merge: a client sending
`{"accent": "#fff"}` gets `{"accent": "#fff", ...all defaults}`, not its previous
settings with one key changed. That is a deliberate contract, and the frontend
type comments say so — the dashboard spreads the current settings and overrides
the changed key.

The alternative, a server-side deep merge, was rejected: merge semantics make
*clearing* a value impossible to express (is `[]` "empty allowlist" or "do not
touch"?), and a merge that gets that wrong on the allowlist field is a security
bug rather than a cosmetic one. Replace-whole is blunt, and it is unambiguous.

### Flow of the code

1. `owned_chatbot` loads the row with `org_id` in the WHERE clause, or 404s.
2. `model_dump(exclude_unset=True)` → only the fields the client mentioned.
3. If settings were sent, the nested value is replaced with a complete dump.
4. `setattr` per field → `commit` → `refresh` → `ChatbotOut`.

### Common gotchas

- **In-place mutation would not have been saved anyway.**
  `chatbot.widget_settings["accent"] = "#fff"` no-ops, because SQLAlchemy tracks
  the dict by identity. `setattr` with a new dict is what marks the row dirty.
- **`exclude_unset` vs `exclude_none` vs `exclude_defaults`** are three different
  things, and only the first gives correct PATCH semantics. `exclude_none` throws
  away a deliberate `null`; `exclude_defaults` throws away a field the client
  explicitly set to its default value.
- **404, not 403, for another tenant's bot** — unchanged from Phase 2, and worth
  re-reading: a 403 confirms the row exists, which hands an attacker a census.

### Interview questions

**Q: What is the difference between PUT and PATCH, and where does it actually
bite?**

A: PUT replaces the whole resource; PATCH applies a partial change. It bites on
the wire, where "field absent" and "field explicitly null" look similar and mean
opposite things — absent is "leave it", null is "clear it". In Pydantic that
distinction is `exclude_unset=True`; in plain dataclasses it usually needs a
sentinel, because `None` is already taken. The trap here was that `exclude_unset`
propagates into nested models, so a nested object stored as one unit gets
partially dumped and silently truncated. The general rule: decide per field
whether it is merged or replaced, and write it down in the type's docstring,
because the client cannot infer it.

**Q: A customer reports that changing their widget's colour deleted their domain
allowlist. How would you find this?**

A: Reproduce with the exact request the dashboard sent, then look at what is
actually written to the column rather than at the API response — the response
here would have looked *correct*, because it re-serialises the model with
defaults filled in. That gap between "what the response shows" and "what the row
contains" is where this class of bug hides. Once found, the fix is a test that
asserts on the stored value, not the response body.

---

## File 14 — `demo/embed-test.html` (new)

### Purpose

The "client site you never touched" from PLAN §Phase 5's done-when. It is a plain
HTML file with hostile CSS, and its only job is to prove that pasting three lines
into a stranger's page produces a working chatbot.

### Analogy

A crash-test dummy. It is not a customer and it is not a demo for a customer; it
exists to be exactly as inconvenient as a real website and to fail loudly if the
widget cannot cope.

### What makes it a real test

The page deliberately includes CSS that would break a naively-injected widget:

```css
button { width: 100%; font-family: cursive; }
```

A widget built without a shadow root renders a full-width cursive launcher here.
That is the point — the file *is* the assertion that file 8's isolation works,
and it is an assertion no unit test can make, because only a browser has a
cascade.

### How to run it

```
# 1. the API (serves the widget assets)
uvicorn app.main:app --reload --port 8000

# 2. the demo page — over HTTP, not file://
python -m http.server 3000 --directory demo
# → http://localhost:3000/embed-test.html
```

Then replace `pk_replace_me_with_a_real_key` with a real key from the dashboard's
settings page.

**`file://` will not work, and the reason is worth knowing.** A page opened from
the filesystem has an *opaque* origin: it sends `Origin: null`, cannot be granted
CORS access, and several browser APIs are disabled for it. Serving over HTTP from
any port gives the page a real origin and makes the whole path behave the way it
will in production.

### Common gotchas

- **The key must be real.** An unknown key returns 401 and the frame renders
  "This chat widget is misconfigured (invalid key)" — which is the correct
  behaviour and a confusing first run.
- **If the bot's `allowed_domains` is non-empty, `localhost` must be in it,** or
  the config call returns 403 and the widget says it is unavailable on this site.
- **The console is part of the test.** A missing `data-bot-key` logs an error; a
  frame that never loads logs a warning after ten seconds. Both are there because
  the person who pasted the snippet wrong is a developer looking at exactly that
  console.
- **This end-to-end run has not been performed** in the build session — booting
  the API loads sentence-transformers, which is not installed in that
  environment. It is the outstanding manual check for the phase's done-when.

---

## File 15 — the dashboard: `lib/api-types.ts`, `components/settings/embed-snippet.tsx`, `settings/page.tsx`

### Purpose

The handoff point of the entire product. Everything built in Phases 1–3 becomes
useful to a customer at the moment they can copy three lines into their own
website — so this component's real job is not "display a string", it is "make
copying it impossible to get wrong".

### Analogy

The label on the back of a router with the Wi-Fi password on it. The information
was always there; putting it somewhere obvious, correct, and copyable is the
whole feature.

### Main pieces

| Piece | What it does |
|---|---|
| `WidgetSettings` interface | mirrors `core/widget.py` — every field required on the wire |
| `Chatbot.widget_settings` | always present, because the server always returns a complete object |
| `ChatbotUpdate.widget_settings?` | optional, and documented as **sent whole** |
| `API_BASE` | `process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"` |
| `snippetFor(publicKey)` | builds the exact `<script>` tag, with `defer` |
| `EmbedSnippet` | fetches bots with an `AbortController`; skeleton / empty / error states |
| `BotSnippet` | the `<pre>`, the copy button, the self-resetting confirmation, the domains note |

### Why the API base comes from the same env var the API client uses

The snippet must point at the deployment the customer's dashboard is actually
talking to. Hardcoding a production URL here would hand a staging user a snippet
that silently talks to production — the kind of bug you find out about from a
customer.

### Why `defer` is in the generated snippet

Without it the script blocks the customer's page from rendering while it
downloads. A widget that delays somebody else's first paint is a widget that gets
removed.

### The three states, and why skeletons not spinners

`failed` → an honest card. `!bots` → skeletons. `bots.length === 0` → an empty
state that says what to do next. Skeletons rather than a spinner because the shape
of what is coming is already known, so the layout can be reserved and the page
never jumps when data lands.

### Accessibility details worth naming

- The copy button is icon-only, so it carries
  `aria-label="Copy the embed snippet for {name}"`.
- The visual tick is not enough on its own — an icon swap gives a screen-reader
  user nothing — so there is a `role="status" aria-live="polite"` sr-only span
  that announces "Snippet copied to clipboard".
- The confirmation **resets itself** after two seconds. A tick that stays forever
  stops meaning "copied just now", which is the only thing it was there to say.
- `overflow-x-auto` on the `<pre>`, not on the page: a long API hostname must
  scroll inside its own box rather than making the whole dashboard scroll
  sideways.

### Honesty in the copy

Two paragraphs under every snippet, and both exist because a customer will
otherwise assume the wrong thing:

- **The key is public**, it ends up in the page source, and that is fine — it only
  allows chatting with this one bot and cannot read documents, conversations, or
  other chatbots.
- **The allowlist state is shown as it is**: either "restricted to *these*
  domains" or "will answer on **any** site the snippet is pasted into". Telling a
  customer their bot is open is better than letting them discover it.

### Common gotchas

- **The clipboard write can fail and is allowed to fail silently.** The Clipboard
  API needs a secure context and a user gesture, and refuses in some embedded
  browsers. The snippet is selectable text either way, so a silent failure leaves
  a working manual path rather than an error the user can do nothing about.
- **The `AbortController` is not optional in dev.** React's double-invoked effects
  fire the request twice on every mount without it, and the response resolves into
  a component that has unmounted.
- **These types are hand-written and can drift.** The comment at the top of
  `api-types.ts` says so and names the exit: swapping to `openapi-typescript`
  replaces the file and nothing else, because every consumer imports the names,
  not the file's origin.

### Interview question

**Q: Your API's types are defined in Python. How do you keep the TypeScript
client in sync?**

A: Three options with a clear ordering. Generate from the OpenAPI schema
(`openapi-typescript`) — no drift possible, at the cost of verbose generated
output and a build step; this is where you should end up. Hand-write and review —
readable, doubles as documentation, drifts the first time someone forgets; only
defensible while the API is still moving, and only with a stated exit. Share a
schema definition language across both — the most correct and the most
infrastructure. What decides it is how often the contract changes and how bad a
silent drift is: for a public payload like `/widget/config`, generation plus a
test that asserts the exact key set is the combination that actually holds.

---

# Phase 5 — wrap-up

## Files changed

**Backend**
| File | Change |
|---|---|
| `app/db/tables.py` | `chatbots.widget_settings` JSONB column |
| `migrations/versions/0003_phase5_widget.py` | new — additive migration |
| `app/core/widget.py` | new — `WidgetSettings`, `parse_widget_settings`, `origin_allowed` |
| `app/api/schemas.py` | `widget_settings` on update/out, new `WidgetConfigOut` |
| `app/security/bot_key.py` | `OriginNotAllowedError`, `effective_origin`, `enforce_origin` |
| `app/api/widget.py` | new — assets router + config router |
| `app/api/chatbots.py` | PATCH fix: nested `exclude_unset` |
| `app/main.py` | both widget routers, `X-Widget-Origin` in CORS |
| `app/widget/{loader.js,frame.html,frame.css,frame.js,__init__.py}` | new — the widget itself |
| `tests/test_widget.py` | new — 29 tests, written first |
| `pyproject.toml` | `package-data` so the widget ships in a wheel |

**Frontend / demo**
| File | Change |
|---|---|
| `lib/api-types.ts` | `WidgetSettings`, wired into `Chatbot` and `ChatbotUpdate` |
| `components/settings/embed-snippet.tsx` | new — the snippet card |
| `app/(dashboard)/dashboard/settings/page.tsx` | real embed section |
| `demo/embed-test.html` | new — the hostile "client site" |

## Verified

- 136 backend tests pass (29 new).
- `ruff check`, `ruff format --check`, `black --check` clean.
- `node --check` on both JS files; `tsc --noEmit` and `eslint` clean.

## NOT verified — the two outstanding checks

1. **`alembic upgrade head && alembic check`** against a live Postgres. Docker was
   not running during the build.
2. **A real browser run of `demo/embed-test.html`.** Booting the API loads
   sentence-transformers, which is not installed in that environment. This is the
   phase's done-when, so it is the check that matters.

## Check against PLAN §6 "done when"

> *You paste the snippet into a plain HTML file and get a working chatbot on a
> "client site" you never touched.*

Every piece exists: `loader.js` served unauthenticated, the iframe UI, the SSE
stream authenticated by the public key, the "Powered by" footer enforced
server-side by plan, and the snippet in dashboard settings. The end-to-end paste
test itself is the outstanding item above.

## LEARNING.md entries to add

- Shadow DOM and iframe isolation (when each, and why both)
- `postMessage` protocols and origin/source validation
- Server-Sent Events, and parsing them over `fetch`
- JSONB configuration columns: validate at the boundary, store loosely
- Idempotency keys
- CORS and preflight (what it protects, and what it does not)

## Interview topics this work touched

1. Public credentials and what actually bounds their abuse (rate limit + quota,
   not secrecy).
2. Browser isolation primitives: shadow DOM vs iframe vs sandbox attributes.
3. SSE vs WebSockets vs polling, and why `EventSource` was unusable here.
4. PATCH semantics, `exclude_unset`, and merge-vs-replace for nested objects.
5. Zero-downtime additive migrations on a non-empty table.

## One thing to practise by hand

**Write the SSE parser from scratch, without looking.** Take a `fetch` response,
get a `ReadableStream` reader, and turn arbitrary network chunks into complete
frames. The two lines that matter are `buffer.split("\n\n")` followed by
`frames.pop()` to keep the partial tail, and `decode(chunk, { stream: true })` for
the multi-byte seam. If you can explain why each of those is necessary, you
understand streaming protocols better than most people who have used one.
