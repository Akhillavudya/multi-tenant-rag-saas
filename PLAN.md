# Multi-Tenant RAG SaaS — Architecture & Build Plan

Production-quality architecture on a $0 stack, with every AI component swappable to premium providers by changing config only.

---

## 1. System overview

```
                        ┌─────────────────────────────────────────┐
                        │              CLIENT SIDE                │
                        │                                         │
   Org admin ──────────►│  Next.js Dashboard (Vercel free)        │
                        │  - auth (Clerk free tier)               │
                        │  - create bots, upload docs, view chats │
                        │                                         │
   End user on ────────►│  Embeddable Widget (vanilla JS + iframe)│
   client's website     │  - talks to API with public bot key     │
                        └───────────────┬─────────────────────────┘
                                        │ HTTPS (SSE streaming for chat)
                        ┌───────────────▼─────────────────────────┐
                        │        FastAPI Backend (API)            │
                        │  - verifies Clerk JWT / bot key         │
                        │  - resolves org_id SERVER-SIDE (always) │
                        │  - chat endpoint: retrieve→rerank→LLM   │
                        │  - usage metering + plan limits         │
                        └──────┬──────────────┬───────────────────┘
                               │              │ enqueue ingestion jobs
                    ┌──────────▼───┐   ┌──────▼──────────────────┐
                    │ Postgres     │   │ Worker (Celery + Redis) │
                    │ (Neon free)  │   │ - parse → chunk → embed │
                    │ orgs, bots,  │   │ - one-time, async       │
                    │ docs, usage  │   └──────┬──────────────────┘
                    └──────────────┘          │ upsert vectors
                                       ┌──────▼──────────────────┐
                                       │ Qdrant (free tier/local)│
                                       │ ONE collection, every   │
                                       │ point tagged org_id +   │
                                       │ chatbot_id (indexed)    │
                                       └─────────────────────────┘

              PROVIDER LAYER (swappable — see section 3)
              ├─ LLM:       Gemini Flash free tier  → Claude/GPT/Ollama
              ├─ Embedder:  bge-small (local)       → OpenAI-3-large/Voyage/BGE-M3
              └─ Reranker:  bge-reranker-v2 (local) → Cohere Rerank
```

**The chat request path (the thing that must be fast):**
1. Widget/dashboard calls `POST /chat` with bot key or session JWT.
2. Backend resolves `org_id` + `chatbot_id` from the key — never from request body.
3. Embed the question (one small call).
4. Qdrant search: top-40 candidates, **mandatory filter** `org_id + chatbot_id`.
5. Rerank 40 → keep top 6.
6. Stream LLM answer (grounded prompt + citations) via SSE.
7. Log conversation, increment usage, enforce plan cap.

**The ingestion path (heavy work, done once, async):**
upload → store file → Celery job → parse → clean → chunk (~600 tokens, 15% overlap) → embed in batches → upsert to Qdrant with payload `{org_id, chatbot_id, document_id, source, page}` → mark document `ready`.

---

## 2. Free stack (dev + demo) and its paid upgrade path

| Layer | Free (build with this) | Paid upgrade (later) | Swap cost |
|---|---|---|---|
| Generation LLM | Gemini Flash free tier (default), Groq free (fallback), Ollama (offline) | Claude Haiku/Sonnet, GPT | env var |
| Embeddings | `BAAI/bge-small-en-v1.5` local (384-dim) | OpenAI `text-embedding-3-large`, Voyage, BGE-M3 | env var + re-embed script |
| Reranker | `BAAI/bge-reranker-v2-m3` local | Cohere Rerank | env var |
| Vector DB | Qdrant local (Docker) / Qdrant Cloud free | Qdrant Cloud paid | connection string |
| SQL DB | Neon free tier | Neon paid | connection string |
| Queue | Redis local (Docker) / Upstash free | managed Redis | connection string |
| Auth | Clerk free tier | Clerk paid | nothing |
| Billing | **Stripe TEST MODE** (fake cards, $0, zero risk) | Stripe live mode | flip one key |
| Frontend hosting | Vercel free | Vercel paid | nothing |
| Backend hosting | Oracle Cloud Always-Free ARM (4 OCPU / 24GB — enough RAM for local embedder+reranker) | any VPS | nothing |

Notes:
- Stripe test mode means you build the **entire** billing system — checkout, webhooks, plans, caps — with fake cards and zero money. Perfect for you.
- Oracle free ARM box: you already planned this for Materia; the same box hosts this backend + worker + local models.
- Free LLM tiers can rate-limit or change; that's fine for a demo. The provider layer makes outages a one-line switch.

---

## 3. The provider abstraction layer (the "little change to upgrade" design)

This is the heart of the swappability requirement. Three interfaces, one factory, all selection via env vars. **No business logic ever imports a vendor SDK directly.**

```
app/providers/
├── base.py          # the three interfaces (contracts)
├── factory.py       # reads settings → returns concrete provider
├── llm/
│   ├── gemini.py    # default (free)
│   ├── groq_llm.py  # fallback (free)
│   ├── ollama.py    # local/offline
│   ├── anthropic_llm.py   # premium (stub now, fill later)
│   └── openai_llm.py      # premium (stub now, fill later)
├── embeddings/
│   ├── bge_local.py       # default (free, local)
│   └── openai_embed.py    # premium
└── rerank/
    ├── bge_local.py       # default (free, local)
    ├── cohere_rerank.py   # premium
    └── noop.py            # pass-through (lets you A/B the reranker's value)
```

```python
# base.py — the contracts
class LLMProvider(Protocol):
    async def stream(self, system: str, messages: list[Message],
                     max_tokens: int) -> AsyncIterator[str]: ...

class EmbeddingProvider(Protocol):
    dimension: int
    async def embed_documents(self, texts: list[str]) -> list[list[float]]: ...
    async def embed_query(self, text: str) -> list[float]: ...

class RerankProvider(Protocol):
    async def rerank(self, query: str, docs: list[str],
                     top_k: int) -> list[tuple[int, float]]: ...
```

```bash
# .env — swapping = editing these lines, nothing else
LLM_PROVIDER=gemini            # gemini | groq | ollama | anthropic | openai
EMBEDDING_PROVIDER=bge_local   # bge_local | openai
RERANK_PROVIDER=bge_local      # bge_local | cohere | noop
```

**Rules that keep swaps trivial:**
1. Vector dimension lives in DB per-bot (`embedding_model`, `dimension` columns). Changing embedders requires re-embedding — write `scripts/reembed.py` in Phase 2 so it's a command, not a crisis.
2. All prompts live in `app/prompts/` as templates, not inline strings.
3. Providers raise a common `ProviderError`; the API layer maps it to clean HTTP errors and (for LLMs) can fall back Gemini→Groq automatically.
4. Per-bot model override column (`model_config` JSON) so a future premium client can run Claude while everyone else runs Gemini — same codebase.

---

## 4. Data model (Postgres)

```
organizations   id, name, clerk_org_id, plan (free|pro|business), created_at
users           id, clerk_user_id, org_id, role
chatbots        id, org_id, name, system_prompt, model_config JSON,
                embedding_model, dimension, status, public_key (widget key)
documents       id, org_id, chatbot_id, filename, source_type (file|url),
                source_url, status (processing|ready|failed), error, pages,
                chunk_count, created_at
conversations   id, org_id, chatbot_id, started_at, channel (widget|playground)
messages        id, conversation_id, role, content, citations JSON,
                tokens_in, tokens_out, latency_ms, created_at
usage_records   id, org_id, period (YYYY-MM), messages_used, docs_ingested
subscriptions   id, org_id, stripe_customer_id, stripe_sub_id, plan,
                status, current_period_end
plans (seed)    free: 1 bot, 100 msg/mo, 5 docs
                pro:  5 bots, 2000 msg/mo, 100 docs
                business: 20 bots, 10000 msg/mo, 1000 docs
```

Qdrant: **one collection** (`chunks`), payload `{org_id, chatbot_id, document_id, text, source, page}`, **keyword indexes on org_id and chatbot_id**. Same pattern as Sage's thread_id filter, promoted to a security boundary.

---

## 5. Repo structure

```
ragsaas/
├── CLAUDE.md                  # instructions for Claude Code (see §8)
├── PLAN.md                    # this file
├── docker-compose.yml         # qdrant + redis (+ postgres optional) for dev
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app, routers, middleware
│   │   ├── config.py          # pydantic-settings, reads .env
│   │   ├── providers/         # §3
│   │   ├── core/
│   │   │   ├── chunking.py    # token-aware splitter w/ overlap
│   │   │   ├── ingestion.py   # parse→clean→chunk→embed→upsert
│   │   │   ├── retrieval.py   # search(org_id, bot_id, query) → reranked chunks
│   │   │   └── generation.py  # grounded prompt build + stream
│   │   ├── api/               # routers: auth, bots, documents, chat, billing, usage
│   │   ├── db/                # SQLAlchemy models + Alembic migrations
│   │   ├── workers/           # celery_app.py, ingest_tasks.py
│   │   ├── security/          # clerk JWT verify, bot-key resolve, rate limit
│   │   └── prompts/
│   ├── tests/
│   │   ├── test_isolation.py  # THE test — cross-org leakage must be impossible
│   │   ├── test_chunking.py
│   │   ├── test_retrieval.py
│   │   └── test_limits.py
│   └── pyproject.toml
├── frontend/                  # Next.js 14 (App Router) + Tailwind + Clerk
│   └── app/ (dashboard)/bots, /bots/[id]/{sources,playground,conversations,settings}, /billing
├── widget/
│   ├── loader.js              # <script> clients paste; injects bubble + iframe
│   └── frame/                 # tiny chat UI served in the iframe
└── scripts/
    ├── seed_demo.py           # demo org + sample docs for showing clients
    └── reembed.py             # migrate a bot to a new embedding model
```

---

## 6. Phase-by-phase build plan

Work strictly in order. Each phase ends with something running + tested. Do not start a phase until the previous phase's "done when" passes.

### Phase 0 — Foundations (1–2 days)
Repo init, `docker-compose up` gives Qdrant + Redis; Neon DB created; FastAPI skeleton with `/health`; Alembic wired; pydantic-settings config; pre-commit (ruff, black); CLAUDE.md written.
**Done when:** `uvicorn` runs, `/health` returns ok, `pytest` runs (even 1 test), `.env.example` exists and no secret is committed.

### Phase 1 — Provider layer + core RAG library (3–5 days)
Build §3 exactly: interfaces, factory, Gemini + Groq + Ollama LLMs, bge_local embedder, bge_local + noop rerankers, premium stubs. Then `core/`: chunking, ingestion (files: PDF/DOCX/TXT via pypdf + python-docx), retrieval (wide top-40 → rerank → top-6), generation (grounded prompt: answer only from context, cite source+page, say "I don't have that information" when absent). A CLI (`python -m app.cli ask ...`) to test end-to-end single-tenant.
**Done when:** you can ingest a PDF and get a fast, cited, accurate streamed answer in the terminal; swapping `LLM_PROVIDER=groq` works with zero code edits; `RERANK_PROVIDER=noop` visibly degrades answer quality (proves the reranker earns its place).

### Phase 2 — Multi-tenancy + async ingestion (4–6 days)
Clerk auth (JWT verified in FastAPI middleware → `request.state.org_id`); orgs/bots/documents CRUD; Celery ingestion worker with status transitions (processing→ready/failed); Qdrant payload filters mandatory in `retrieval.search()` — the function signature **requires** org_id and bot_id, there is no unfiltered path; `scripts/reembed.py`.
**Done when:** `test_isolation.py` passes: create Org A and Org B, ingest different docs, prove Org A's queries can never return B's chunks — including adversarial attempts (forged bot_id in request body, missing filter). This test is sacred; it runs in CI forever.

### Phase 3 — Chat API + metering (3–4 days)
`POST /chat` with SSE streaming; bot-key auth for widget traffic (public_key → org/bot lookup, per-key rate limit); conversation + message logging with citations, tokens, latency; usage increment per message; plan-cap enforcement (429 + friendly "limit reached" payload when over); Gemini→Groq automatic fallback on provider errors.
**Done when:** curl streams an answer token-by-token; the 101st free-tier message is politely refused; usage numbers in DB match messages sent.

<!-- ### Phase 4 — Dashboard (5–8 days; your biggest new-skill phase)
Next.js + Clerk + Tailwind. Pages: bot list/create; sources tab (upload w/ drag-drop, live status via polling, delete); playground (streamed chat to test the bot); conversations viewer; settings (system prompt, model — reads provider list from API); usage bar vs plan.
**Done when:** a non-technical person could sign up, create a bot, upload a PDF, and chat with it — without you explaining anything. -->
# PROJECT: Multi-Tenant RAG SaaS — Phase 4: Luxury Dashboard

Extends `PLAN.md` §6 Phase 4. Phases 1–3 are done (provider layer, multi-tenancy,
chat API + metering). This document is the deep plan for the dashboard, built to a
"luxury tooling" bar. Stack unchanged: **Next.js 14 (App Router) + Tailwind + Clerk +
shadcn/ui**, talking to the Phase 3 FastAPI backend.

---

## 0. Read this first — what "luxury" means for a *dashboard*

Landing-page luxury and dashboard luxury are opposites. A marketing page earns a "wow"
through spectacle: big motion, mesh gradients, magnetic hover, `py-40` heroes. A daily-use
tool earns "expensive" through the reverse — **restraint, density that feels calm, and
interactions that feel instant.**

The reference set (study these, in this order): **Linear, Vercel, Supabase, Stripe,
Mercury, Attio, Raycast.** What they share:

- One north-star metric surfaced first; everything else is progressive disclosure.
- A cool near-black base with **one** saturated accent — the only vivid thing on screen.
- Borderless cards: hierarchy from surface elevation, not 1px borders or drop shadows.
- Obsessive 4px spacing rhythm; the brain reads it as "orderly" before it reads content.
- Optimistic UI: actions land instantly, the network catches up in the background.
- A Cmd+K command palette. This one detail signals "serious tool" more than any gradient.

**The single mistake to avoid:** do not point a marketing-page aesthetic at this dashboard.
The luxury is in the token system and the interaction feel, not in animation.

---

## 1. Direction decision — Dark-first "tooling luxury"

**Chosen direction: dark-first, cool-grey base, single accent.** (Linear / Vercel /
Supabase school.)

Why this and not warm-editorial light:
- The product is technical (a RAG platform). Dark-first borrows visual language from code
  editors and signals "built by someone who ships," which is exactly the credibility
  signal your US business buyers scan for in the first 3 seconds.
- Dark-first is now the premium *standard* for tooling, not a variant. Getting it right is
  table stakes for looking expensive in this category.
- It ties cleanly to the demo strategy: the whole point of this SaaS is to prove you can
  build production systems. A composed dark dashboard is the proof.

**When you would flip to warm-editorial light instead:** if you later reposition the
product toward non-technical SMB owners (salons, clinics) who find dark UIs cold. If so,
the token system below is the *only* thing that changes — pages don't. That is the payoff
of doing tokens first.

**Ship both themes at equal quality anyway.** Dark is the designed default; light exists
and is respected. Because everything is a CSS variable + `data-theme`, this is a token
concern, not a rebuild.

**Accent color — pick exactly one saturated hue:**
- *Pure tooling feel:* a Linear-style violet/indigo (`#6E56CF`–`#7C6BF0` range on dark).
- *Tie the demo to your freelance brand:* a refined, more saturated version of your
  portfolio's pine green reads well on a dark base and makes your whole portfolio cohere —
  the dashboard, the landing page, and the widget all feel like one studio. Worth doing if
  a prospect will see both.
- Decide once, put it in `--accent`, never introduce a second saturated color.

---

## 2. How to use your Claude Code skills here (and which to skip)

Honest read: your three *premium style* skills (`/high-end-visual-design`,
`/premium-frontend-ui`, `/minimalist-ui`) are all tuned for **marketing sites**, not
daily-use tools. Their layout signatures (oversized heroes, scroll theatrics, section
padding) are wrong for a dashboard. So the rule from your own notes holds hard here:
**the project's own design system wins.** Build tokens first; let a style skill *inform*
the tokens, never drive the pages.

**Use, in this exact way:**

| Skill | How to use it in Phase 4 |
|---|---|
| `/high-end-visual-design` | Invoke **once**, at the start of §3, to mine its **Ethereal Glass** archetype (dark OLED, restrained) and **Double-Bezel** nested-card technique. Extract *token decisions* (surface steps, radii, accent discipline) into your design system. Then close it. Do **not** let it lay out pages. |
| `shadcn` (auto) | The component foundation. Enforces the correctness rules (semantic tokens like `bg-primary` not `bg-blue-500`, `size-10` not `w-10 h-10`, `gap-*` not `space-*`, Dialog needs DialogTitle). Your components map straight onto the token layer. |
| `frontend-design` (built-in) | The actual UI craft base for building each page — keeps output from looking templated without imposing a marketing aesthetic. |
| `copywriting` (auto) | Empty states, onboarding checklist, "limit reached" and error microcopy. These are conversion surfaces, not decoration — see §7. |
| `dataviz` | Read before building the usage / analytics charts (§6). Sparklines, the KPI strip, decile-style bars. |
| `gsap-react` + `gsap-core` | **Restrained** micro-motion only, and only where CSS can't do it — e.g. a number count-up on the usage meter, or the onboarding "ready" moment. |

**Skip / do not invoke for this dashboard:**
- `/bento` — mandates **Inter**, which your other style skills ban; it would fight the token system. (You can still *use bento-grid layout* for the overview page without the skill.)
- `/industrial-brutalist-ui`, `/mobile-app-ui-design`, `/premium-frontend-ui` — wrong context or redundant here.
- `gsap-scrolltrigger` / scroll theatrics — a dashboard is not a scroll narrative. Motion is sub-100ms feedback, never spectacle.

**One style skill per project rule:** honored. `/high-end-visual-design` is the single
reference you read into tokens; the tokens then drive everything.

---

## 3. Build the design-token layer FIRST — this *is* the luxury

Do this before any page. Everything downstream references these variables. Ship as CSS
custom properties on `:root` + `[data-theme]`, mapped into `tailwind.config` and
`shadcn`'s theme tokens.

### Surfaces — 4 elevation levels (non-negotiable for premium dark)
A single grey is a "grey app." You need distinct lightness steps, not shadows:

```
--bg-base      #0E1015   /* page background — cool near-black, NOT #000 */
--bg-surface   #16181F   /* cards, sidebar, panels */
--bg-elevated  #1E212B   /* nested cards, hover/active states */
--bg-overlay   #262A36   /* modals, popovers, command palette, dropdowns */
```
Rule: a modal sits on a lighter surface than a panel, which sits on a lighter surface than
base. Hierarchy = lightness, not borders. Cards are **borderless** — elevation defines them.
(Keep one hairline `--border #FFFFFF0D` available for tables/inputs where a rule genuinely
helps, used sparingly.)

### Accent — the only saturated color
```
--accent        (your chosen hue, §1)
--accent-hover  ~8% lighter
--accent-subtle (accent @ 12% opacity — for selected rows, active nav)
```
Everything else — text, icons, chrome — is desaturated grey. The accent marks exactly one
thing per view: the "do this next" action. That scarcity is what reads as composed.

### Text (on dark)
```
--text-primary    #E7E9EE   /* not pure white — softer, less harsh */
--text-secondary  #A0A4AD
--text-tertiary   #6B6F78   /* labels, metadata */
```

### Semantic status (keep meaningful in dark — don't mute into invisibility)
```
--success #3BA776   --warning #D9A441   --error #E5484D   --info --accent
```

### Type
- **Body / UI:** `Geist` (free, Vercel's own — perfect for this category).
- **Numbers / data / IDs / code / mono metadata:** `Geist Mono`. Tabular numerals for any
  metric or usage figure so digits don't jitter.
- Alt if you want more character in headings: `Plus Jakarta Sans`. Avoid Inter here only
  because your style-skill palette bans it — Geist is the stronger, distinct choice anyway.
- Ramp: 12 / 13 / 14 / 16 / 20 / 24 / 32. UI text is 13–14. Resist going big.

### Spacing, radius, motion
- **Spacing: strict 4px grid** — 4 / 8 / 12 / 16 / 24 / 32 / 48. Every gap, pad, size.
- **Radius:** 8px inputs/buttons, 12px cards, 16px modals. Double-Bezel = outer 16 / inner 12.
- **Motion:** 120–160ms, custom cubic-bezier (e.g. `cubic-bezier(0.32, 0.72, 0, 1)`), never
  `linear`/`ease-in-out`. Animate **only** `transform` and `opacity`. Honor
  `prefers-reduced-motion`.

**Done when:** a `tokens.css` + `tailwind.config` + shadcn theme exist; flipping
`data-theme` gives a complete, equal-quality light mode; no raw hex appears in any component.

---

## 4. App shell & information architecture

Build the shell once; every page slots into it.

- **Sidebar:** 240–260px, `--bg-surface`. Nav items **36px tall** (desktop precision, not
  44px mobile targets). Active item uses `--accent-subtle` background + `--accent` text.
  Sections: Overview · Bots · (per-bot: Sources / Playground / Conversations / Settings) ·
  Usage · Billing. Icons: thin, consistent set (Phosphor or Radix — not thick Lucide-heavy).
- **Org switcher** (top of sidebar): Clerk org context. `org_id` is display-only here —
  the backend still resolves it server-side (Phase 2 rule). Never trust it client-side.
- **Command palette (Cmd+K):** shadcn `Command` (cmdk). Jump to any bot, any page, or run
  actions ("New bot", "Upload doc", "Open playground"). This is the highest-leverage
  luxury detail in the whole phase — ship it early, in 4.0.
- **Top bar:** breadcrumb + a usage pill (messages used / plan cap) that turns amber near
  the limit and links to Billing. Quiet until it matters.
- **Content:** max-width ~1200px, generous but not sprawling. The top 80–120px of each
  page is prime real estate — no "Welcome!" banner there.

---

## 5. Sub-phases (strict order — each ends with something demoable)

Ordered so the PLAN.md §6 done-when lands as early as possible: *a non-technical person can
sign up → create a bot → upload a PDF → chat with it, unaided.* That path is 4.0→4.3.

### 4.0 — Design system + app shell + Cmd+K
Tokens (§3), shell (§4), Clerk auth wired into Next.js middleware, protected routes,
command palette skeleton, light/dark toggle.
**Done when:** you can log in, see the empty shell in both themes, and Cmd+K opens.

### 4.1 — Bots: list + create
Bot grid (borderless cards: name, status dot, doc count, last-active). "New bot" modal
(name, optional system prompt). Empty state is a real first-run screen, not a blank page.
**Done when:** create a bot, see it appear **optimistically** (before the API returns),
land on its detail page.

### 4.2 — Sources tab (per bot)
Drag-and-drop upload zone; document list with **live status** (`processing → ready /
failed`) via polling; per-doc chunk count / pages / error; delete with confirm.
**Done when:** drop a PDF, watch it move processing→ready without refresh, see chunk count.
Failed docs show the real error, not a generic toast.

### 4.3 — Playground (per bot) — the money screen
Streamed chat (SSE) to test the bot. Token-by-token render. **Citations rendered as
chips** (source + page) under each answer — this is your trust differentiator, make it
beautiful. Show retrieval honestly: when the bot says "I don't have that information,"
display it calmly, don't hide it.
**Done when:** ask a question, watch a grounded, cited answer stream in. *This is the demo
you show clients* — polish it most.

> After 4.3 the PLAN.md Phase 4 done-when is met. 4.4–4.6 complete the product.

### 4.4 — Conversations viewer
List of end-user conversations (from widget + playground), filterable by bot. Thread view
with role, content, citations, latency, token counts (the Phase 3 logging surfaced).
**Done when:** a real widget conversation appears here with its citations and latency.

### 4.5 — Settings (per bot)
System prompt editor; model picker that **reads the provider list from the API** (never
hardcoded — respects the Phase 3 provider factory); public widget key with copy button +
"regenerate"; danger zone (delete bot).
**Done when:** change the system prompt, see behavior change in the playground; switching
model provider works with zero redeploy.

### 4.6 — Usage + plan surface
Per-org usage: messages used / cap, docs ingested, a small trend chart (`dataviz`).
Plan card showing current tier + what each unlocks. This is the bridge into Phase 6
(Stripe) — the "Upgrade" button can stub to `/billing` for now.
**Done when:** usage numbers match the DB; hitting the free cap shows a graceful, on-brand
"limit reached" state (not a raw 429).

### 4.7 — Empty states, onboarding, first-run
Treat first-run as a feature. A 3-step activation checklist on the Overview page: *Create a
bot → Upload a document → Send a test message.* Each empty state teaches the next action.
Use `copywriting` for every line here.
**Done when:** a stranger with zero explanation completes all three steps from the checklist
alone.

### 4.8 — Polish pass (what separates $$ from $$$)
Skeleton loaders (never spinners); optimistic UI on every create/delete; hover-elevation
micro-interactions; toast + inline feedback; full keyboard support; responsive down to
tablet; a11y (focus rings, contrast, screen-reader table semantics); 60fps check.
**Done when:** the polish checklist in §6 all passes.

---

## 6. Luxury detail checklist (apply throughout)

- **KPI strip** on Overview: 3–4 cards (total messages, active bots, docs indexed, avg
  latency), each = big number (Geist Mono, tabular) + trend arrow + a sparkline.
- **Skeleton loaders**, never spinners. Content fades in; layout never jumps.
- **Optimistic UI everywhere.** Create/delete/rename land instantly; roll back on failure.
  Animations should signal "done," not "processing."
- **Empty states are features** — every one teaches the next action and links to it.
- **Citations as first-class UI** — chips, hover-to-preview source. Your trust weapon.
- **Feedback:** toasts for async results, inline for validation. Never a silent action.
- **Keyboard-first:** Cmd+K everywhere; `⌘↵` to send in playground; `Esc` closes overlays.
- **Motion budget:** transform/opacity only, 120–160ms, custom easing, reduced-motion
  respected. If a motion doesn't clarify state, delete it.

---

## 7. Production bar (carried from PLAN.md §7) + Phase 4 exit

- No secrets in the client bundle. `org_id` and plan limits are **never** trusted from the
  browser — the backend resolves them (Phase 2/3 rules stand).
- Every API call: loading + error + empty state. No unhandled promise leaves a dead screen.
- Type-safe API client (generated or hand-typed against the FastAPI schema).
- Structured, consistent components; tokens only, no raw hex; shadcn correctness rules on.
- `prefers-reduced-motion`, WCAG 2.2 AA contrast (verify on a real monitor in a dark room,
  not a calibrated display), keyboard nav.

**Phase 4 is done when:** a non-technical person signs up, creates a bot, uploads a PDF,
and chats with it — cited answers streaming — **without you explaining anything**, and the
whole thing looks like a tool someone would pay for. Then: *"Review this phase against
PLAN.md §6 and PHASE4 §5 'done when' criteria"* before moving to Phase 5 (widget).

---

## 8. Session slicing for Claude Code

One sub-phase (§5) per session. Suggested opening line each time:

> "We're in Phase 4 of the RAG SaaS, sub-phase 4.X per PHASE4_DASHBOARD_PLAN.md. The design
> tokens in §3 are the source of truth — use `bg-surface`/`accent` semantic tokens only,
> never raw hex. Build only 4.X. Show me the plan before writing components."

Rules for the sessions:
- Tokens first, always. If a component needs a color that isn't a token, the token is
  missing — add it to the system, don't inline a hex.
- Ask for the isolation/limit behavior to be respected on any data call (no client-trusted
  `org_id`).
- Commit per sub-phase; run the build + lint before committing.
- Never let it invoke a marketing style skill mid-build or add `gsap-scrolltrigger`.

### Phase 5 — Embeddable widget (2–4 days)
`loader.js` (paste-able `<script data-bot-key="...">`) injects a chat bubble; iframe chat UI (isolated CSS); streams from `/chat` with the public bot key; "Powered by ..." footer; embed-code snippet shown in dashboard settings.
**Done when:** you paste the snippet into a plain HTML file and get a working chatbot on a "client site" you never touched.

### Phase 6 — Billing in Stripe TEST MODE (3–5 days)
Products/prices for free/pro/business; Checkout session from `/billing`; webhook handler (`checkout.session.completed`, `customer.subscription.updated/deleted`) flips org plan; customer portal link for cancel/upgrade; limits already enforced from Phase 3 now vary by plan.
**Done when:** with Stripe test card `4242...`, you can upgrade an org, watch caps rise, cancel, and watch it downgrade — end to end, $0 spent, zero financial risk.

### Phase 7 — Deploy + demo polish (3–5 days)
Frontend → Vercel; backend + worker + Qdrant + Redis → Oracle free ARM (docker compose, Caddy for HTTPS); `seed_demo.py` creates a demo org with sample docs; landing page with live widget on it; README with architecture diagram + a metrics section (answer latency p50/p95, retrieval hit-rate on a 20-question eval set — reuse your Sage Phase-C eval-harness approach); short Loom-style demo video.
**Done when:** you can send one URL to a stranger and they can try the bot in 30 seconds.

### Stretch (post-v1, in demand order)
Website-URL ingestion (trafilatura crawler, page/depth caps, robots.txt) → hybrid retrieval (Qdrant sparse+dense) → team members per org → BYOK per-org keys → conversation analytics.

**Total: roughly 4–7 weeks part-time.** Phases 1–3 are the résumé; Phases 4–6 are the product.

---

## 7. Production-quality bar (applies to every phase)
- No secrets in code, ever. `.env` + `.env.example`; `.gitignore` from Phase 0.
- Every provider call has a timeout and typed errors; API returns clean JSON errors.
- Structured logging (org_id, bot_id, request_id on every line).
- Migrations only via Alembic; never hand-edit the DB.
- `test_isolation.py` + `test_limits.py` run in CI (GitHub Actions) on every push.
- Type hints everywhere; ruff + black enforced by pre-commit.

## 8. Working with Claude Code (put this in CLAUDE.md)
- Reference this plan: "We are in Phase N of PLAN.md. Build only X."
- One phase-slice per session; commit small, run tests before committing.
- Ask for tests first on security-critical code (isolation, limits, webhooks).
- Never let it hardcode a key or bypass the provider factory "just to test."
- After each phase: "Review this phase against PLAN.md §6 'done when' criteria."