<div align="center">

# Multi-Tenant RAG SaaS

**A chatbot that only answers from *your* documents.**

Organizations sign up, upload their PDFs and docs, and get an embeddable assistant
that cites its sources and refuses to guess when the answer isn't there.

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![Postgres](https://img.shields.io/badge/Postgres-Neon-4169E1?logo=postgresql&logoColor=white)
![Qdrant](https://img.shields.io/badge/Qdrant-vector%20DB-DC244C)
![Celery](https://img.shields.io/badge/Celery-Redis-37814A?logo=celery&logoColor=white)
![Clerk](https://img.shields.io/badge/Auth-Clerk-6C47FF?logo=clerk&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-test%20mode-635BFF?logo=stripe&logoColor=white)

<img src="docs/screenshots/10-cited-answers.png" alt="Conversation transcript: answers with numbered citations and source chips, plus a refused out-of-scope question" width="900">

</div>

---

## Highlights

- **Hard tenant isolation.** Every vector search is filtered by `org_id` + `chatbot_id`,
  and the org is resolved server-side from the JWT or bot key, never from the request body.
  A dedicated test suite tries to read across tenants and must fail.
- **Grounded, cited answers.** Retrieve 40 candidates → rerank to the best 6 → stream the
  answer over SSE with page-level citations. If nothing relevant is found, the bot says so
  instead of hallucinating.
- **Swappable AI providers.** LLM, embedder and reranker sit behind one factory. Switching
  Gemini → Groq → Ollama (or a paid model) is an `.env` edit, not a code change, and
  Gemini automatically falls back to Groq if it fails before the first token.
- **Embeddable widget.** One `<script>` tag puts the chatbot on any website. The launcher
  lives in a shadow root and the chat in an iframe, so the host page's CSS can't break it,
  and the public bot key can only chat with that one bot.
- **Measured, not guessed.** A 46-question evaluation set scores retrieval and answers:
  100% answer accuracy and 100% refusal of unanswerable questions with the reranker on
  ([details below](#evaluation)).
- **A dashboard you can run a support bot from.** Conversation inbox with sources and
  latency per answer, per-bot instructions and model choice, widget-key rotation, and a
  usage page with quota meters and a daily trend.
- **Async ingestion.** Uploads return immediately; a Celery worker parses → chunks →
  embeds → upserts in the background (Uploading → Queued → Ready in ~4 s for a small PDF).
- **SaaS plumbing.** Per-plan limits on bots, documents and monthly messages, Redis token-bucket
  rate limiting, idempotent message metering, and Stripe billing in test mode.
- **Built on a $0 stack.** Neon, Upstash, Qdrant Cloud, Clerk and the Gemini / Groq free tiers.
  Local `bge-small` embeddings and the `bge-reranker` run on CPU.

---

## Walkthrough

### 1. Sign in

| Landing | Sign in |
|:---:|:---:|
| <img src="docs/screenshots/01-landing.png" alt="Landing page" width="440"> | <img src="docs/screenshots/03-sign-in.png" alt="Clerk sign-in with the demo account" width="440"> |

Authentication is handled by Clerk. The backend verifies every request's JWT (RS256, issuer
pinned) and maps it onto its own `organizations` row, so deleting an org revokes access instantly.

### 2. Create a chatbot

| Your bots | New bot |
|:---:|:---:|
| <img src="docs/screenshots/04-chatbots.png" alt="Chatbots list" width="440"> | <img src="docs/screenshots/05-new-bot.png" alt="New bot dialog" width="440"> |

Each bot has its own system prompt, its own documents and a public widget key. The free plan
allows one bot; the API enforces the cap server-side, not just in the UI.

### 3. Upload documents

| Ingesting | Ready |
|:---:|:---:|
| <img src="docs/screenshots/06-uploading.png" alt="Document uploading and queued" width="440"> | <img src="docs/screenshots/07-sources-ready.png" alt="All three documents ready" width="440"> |

PDF, DOCX, TXT and Markdown, up to 25 MB. The file is size-checked while streaming,
de-duplicated by content hash, and handed to a Celery worker *after* the database commit.
The list polls until every document is `Ready` (or `Failed`, with a reason).

### 4. Chat with your documents

| Playground | Streaming |
|:---:|:---:|
| <img src="docs/screenshots/08-playground.png" alt="Empty playground" width="440"> | <img src="docs/screenshots/09-streaming.png" alt="Answer streaming in" width="440"> |

Answers stream token-by-token over Server-Sent Events. Each one shows its sources plus
total latency and time-to-first-token.

Ask something the documents don't cover and the bot answers *"I don't have that information"*
instead of making something up.

### 5. Review every conversation

*(The screenshot at the top of this page.)* Every thread from the playground and the website widget lands in one inbox, filterable by bot.
Inline `[file p.N]` citations from the model become numbered superscripts that match the source
chips, and each answer shows its latency and token counts, which is the first place to look when
an answer is wrong. The last exchange above is the bot declining a question its documents
don't cover.

### 6. Tune each bot and watch usage

| Bot settings | Usage |
|:---:|:---:|
| <img src="docs/screenshots/14-bot-settings.png" alt="Per-bot settings: name, instructions, model provider" width="440"> | <img src="docs/screenshots/15-usage.png" alt="Usage page with quota meters and messages-per-day chart" width="440"> |

Each bot has its own instructions and can be pinned to a different model. The options come from
the backend's provider registry, and a change applies on the next message with no redeploy. The
same tab regenerates the widget key (the old one stops working immediately) and deletes the bot.
The usage page reads the same counters the API uses to enforce plan caps, so what it shows and
what the API refuses always agree. Hitting a cap shows an upgrade prompt, not an error.

### 7. Embed it on any website

| Embed snippet | On a site we never touched |
|:---:|:---:|
| <img src="docs/screenshots/16-embed-snippet.png" alt="Settings page with the embed script tag" width="440"> | <img src="docs/screenshots/17-widget.png" alt="Chat widget open on a plain demo website" width="440"> |

Paste one script tag before `</body>`. The demo page (`demo/embed-test.html`) deliberately
styles every `<button>` as a full-width yellow block in a cursive font; the widget still renders
as a pill in the corner because it is isolated in a shadow root and an iframe. Each bot can
restrict which domains may embed it, and the "Powered by" footer is enforced server-side by plan.

### 8. Billing and quick navigation

| Plans (Stripe test mode) | Command palette (`Ctrl K`) |
|:---:|:---:|
| <img src="docs/screenshots/11-billing.png" alt="Billing page with Free, Pro and Business plans" width="440"> | <img src="docs/screenshots/13-command-palette.png" alt="Command palette searching for Billing" width="440"> |

---

## Architecture

```
  Org admin ──► Next.js dashboard (Clerk auth)        End user ──► Embeddable widget
                        │                                              │ (public bot key)
                        └──────────────┬───────────────────────────────┘
                                       │ HTTPS · SSE for chat
                       ┌───────────────▼────────────────┐
                       │         FastAPI backend         │
                       │ verify JWT / bot key → org_id   │
                       │ retrieve → rerank → stream LLM  │
                       │ metering · plan limits · Stripe │
                       └──────┬─────────────────┬────────┘
                              │                 │ enqueue
                     ┌────────▼──────┐  ┌───────▼─────────────────┐
                     │ Postgres      │  │ Celery worker (Redis)   │
                     │ orgs, bots,   │  │ parse → chunk → embed   │
                     │ docs, usage   │  └───────┬─────────────────┘
                     └───────────────┘          │ upsert
                                        ┌───────▼─────────────────┐
                                        │ Qdrant: one collection, │
                                        │ every point tagged      │
                                        │ org_id + chatbot_id     │
                                        └─────────────────────────┘
```

**Chat path:** resolve tenant → embed question → Qdrant top-40 (mandatory tenant filter)
→ cross-encoder rerank to top-6 → grounded prompt → stream answer → log message, citations,
tokens and latency → count it against the plan.

**Provider layer** (`backend/app/providers/`), all chosen by environment variable:

| Role | Default (free) | Alternatives |
|---|---|---|
| LLM | Gemini `gemini-2.5-flash` | Groq `gpt-oss-120b` (auto-fallback), Ollama, Anthropic, OpenAI |
| Embeddings | `BAAI/bge-small-en-v1.5` (local, 384-dim) | OpenAI |
| Reranker | `BAAI/bge-reranker` (local) | Cohere, no-op (for A/B testing) |

---

## Evaluation

Measured with a built-in harness (`backend/evals/`) on 4 fictional-company policy
documents (3 Markdown + one 8-page PDF, 30 chunks) and a 46-question golden set:
37 answerable questions plus 9 the bot must refuse. Facts are invented so
the model can't answer from memory, and documents deliberately contain
look-alike facts ("30 days from purchase" vs "30 days from delivery").

| Metric | Reranker on | Reranker off |
|---|---:|---:|
| Hit@1 (right passage ranked first) | **86.5%** | 64.9% |
| Hit@6 (right passage among the 6 the LLM sees) | **100%** | 94.6% |
| MRR@6 | **0.919** | 0.770 |
| Answer accuracy (37 answerable) | **100%** | 94.6% |
| Refusal recall (9 unanswerable) | **100%** | 100% |
| Citation validity (no invented sources/pages) | 100% | 100% |
| PDF page accuracy | 100% | 100% |
| Total latency p50 / p95 | 15.9 s / 22.8 s | 1.9 s / 5.1 s |

Without the reranker, a look-alike passage from another document led to a
confident, cited, **wrong** answer. The reranker prevents that, but on CPU it
costs ~12.6 s per query at 30 candidates, so cutting candidates or using a hosted
reranker is the next optimisation. Full method, per-question ablation and
limitations: [`docs/eval_results.md`](docs/eval_results.md).

```bash
cd backend && python -m evals.run_eval --local-qdrant            # reranker from .env
cd backend && python -m evals.run_eval --local-qdrant --reranker noop
```

---

## Tech stack

| Layer | Tools |
|---|---|
| Backend | FastAPI, SQLAlchemy 2, Alembic, Pydantic v2, Celery |
| Data | Postgres (Neon), Qdrant Cloud, Redis (Upstash) |
| AI | Gemini, Groq, sentence-transformers (bge embedder + reranker) |
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS v4, shadcn/ui, cmdk |
| Auth and billing | Clerk, Stripe (test mode) |
| Quality | pytest (201 tests), ruff, black, pre-commit, ESLint, TypeScript strict |

---

## Run it locally

**Prerequisites:** Python 3.11+, Node 20+, and either Docker (local Postgres, Redis and
Qdrant through `docker-compose.yml`) or free accounts on Neon, Upstash and Qdrant Cloud.
You also need Clerk keys and a Gemini or Groq API key.

```bash
# 1. Configuration: copy the templates and fill in your keys
cp .env.example .env
cp frontend/.env.local.example frontend/.env.local

# 2. Infrastructure (skip if you use the cloud services)
docker compose up -d

# 3. Backend API
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -e ".[dev]"
alembic upgrade head
uvicorn app.main:app --port 8000

# 4. Ingestion worker (second terminal, inside backend/)
celery -A app.workers.celery_app worker --loglevel=info --pool=solo

# 5. Dashboard (third terminal)
cd frontend
npm install
npm run dev            # http://localhost:3000
```

**Try it:** with a Clerk development instance you can sign in as `demo+clerk_test@example.com`
using the verification code `424242`, so no real inbox is needed.

**Try the widget:** copy a bot's snippet from **Settings**, put its key in the `data-bot-key`
attribute at the bottom of `demo/embed-test.html`, then serve the folder over HTTP (a `file://`
page can't call the API):

```bash
python -m http.server 5500 --directory demo   # open http://localhost:5500/embed-test.html
```

**Swap the model:** set `LLM_PROVIDER=groq` (or `ollama`), or change `GEMINI_MODEL` / `GROQ_MODEL`
in `.env` and restart. No code changes.

**Tests:**

```bash
cd backend && pytest
```

---

## Project layout

```
backend/
  app/
    api/          FastAPI routers: bots, documents, chat, conversations, billing, widget
    core/         chunking, extraction, ingestion, retrieval, generation, metering
    providers/    LLM / embedding / rerank / billing implementations + factory
    security/     Clerk JWT verification, bot-key resolution, rate limiting
    workers/      Celery app and ingestion tasks
    widget/       embeddable loader.js + iframe chat UI
  migrations/     Alembic
  tests/          including test_isolation.py (cross-tenant leakage must be impossible)
  evals/          RAG eval harness: policy corpus, golden set, run_eval.py, results/
frontend/         Next.js dashboard (bots, sources, playground, conversations, usage, billing, settings)
demo/             embed-test.html: a plain "client site" for trying the widget
docs/
  explanation/    per-phase design notes
  eval_results.md measured retrieval/answer accuracy + reranker ablation
  screenshots/    the images above
PLAN.md           full architecture and phase plan
LEARNING.md       concept notes written while building
```

---

<div align="center">
<sub>Built as a learning project: production patterns on a free stack, with every provider swappable.</sub>
</div>
