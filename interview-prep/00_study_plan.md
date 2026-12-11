# 00 — Six-Day Interview Study Plan for Multi-Mind (learn it, write it, then say it in English)

> **Multi-Mind** is the CV name of this project (the multi-tenant RAG SaaS in this repo).
> Goal: explain it clearly in English in an **AI Engineer / GenAI Engineer /
> Python Backend** interview, **defend every keyword on the CV**, and
> **write basic RAG code from memory**.
> Time: **6 days, about 2 hours 15 minutes a day**. Answers are spoken with
> **Win + H** (voice typing).
> This file is the map. The study material already exists in this repo:
> `LEARNING.md` (concepts), `docs/explanation/phase_N_explanation.md` (file-by-file
> depth) and the real code in `backend/app/`.

**If you only have 5 days:** on Day 5, read Topic 2 (billing and widget) yourself
instead of doing it in the session, and do a 45-minute mock interview in its place.

---

## 1. How every session works

**To start, type:** `Start Day 1` (or `Start Day 2`, ... or `continue`).

| Step | Time | What happens |
|---|---|---|
| Warm-up | 5 min | Quick questions on yesterday's weak spots (skipped on Day 1) |
| Topic 1 | 40 min | Teach, code walk, interview round, code drill |
| Topic 2 | 40 min | Teach, code walk, interview round, code drill |
| Topic 3 | 40 min | Teach, code walk, interview round, code drill |
| Rapid fire | 10 min | Mixed short questions on the whole day, **CV keywords first** |
| Wrap-up | 5 min | Progress tracker is updated (section 8) |

You can stop after any topic and type `continue` later. The session picks up where it stopped.

### Inside one topic (40 minutes)

1. **Teach + code walk (15 min).** Simple English, one everyday example, every new
   word explained. Then we open the real file and you see where each idea lives.
   The topic's **CV keywords** (section 2) are taught here by name.
2. **Interview round (20 min).** 4-5 questions, one at a time. You answer with Win + H.
   **The first question always starts from your CV wording**, for example:
   "Your CV says *two-stage retrieval reranks top-40 to top-6*. Explain that."
3. **After every answer you get:**
   - a **score out of 5**
   - **content fixes**: what was missing or wrong
   - **English fixes**: grammar and word choice
   - a **better version** of your answer, to read aloud once
   - a **follow-up question** based on what you just said, like a real interviewer
4. **Code drill (5 min).** You type one small piece of code from memory (5-15 lines),
   then explain it aloud.
5. **Recap.** Three sentences to remember, plus a **one-line answer for each CV keyword** of the topic.

Follow-ups go deeper each time: *what* → *why* → *why not the other way* →
*what breaks at scale* → *what would you change*. If you can answer the third
"why", you know the topic.

If you do not know an answer, say so the way you would in the interview
("I have not used that, but here is how I would think about it"). That is scored too.

### How deep each topic goes

- **CORE** — you must explain it, defend the decisions, and write the small code. Most time goes here.
- **KNOW** — you must explain the idea and the flow clearly. No code from memory.
- **ONE-LINE** — listed in section 7. One sentence is enough.

### Voice typing rules (Win + H)

- Win + H sometimes writes the wrong word ("rack" for "RAG", "quadrant" for
  "Qdrant", "salary" for "Celery"). Those are not counted as English mistakes.
- If a sentence is unclear, you will be asked to say it again.
- Speak in full sentences, the way you would in the interview. Do not type notes.
- Tip: set the voice typing language to **English (India)** if it mishears you often.

### Rules for Claude in these sessions

- `Start Day N` means interview-prep mode. It is **not** a build phase, so the
  "one file at a time" build workflow in `CLAUDE.md` does not apply. Do not edit
  project code in these sessions.
- Teach first, then ask. Never ask about something that was not taught yet.
- Define every term the first time it appears, in plain English (jargon rule).
- Ask one question, then wait. Do not show the model answer before the attempt.
- Start each interview round from the CV wording, and cover every ★ keyword of
  the day (section 2) before the session ends.
- Be honest with scores. A 3/5 that says why is more useful than a kind 5/5.
- Only use facts that are true in this repo. Check the file before quoting a number.
- Keep to the clock. If a topic runs long, cut questions on KNOW topics, never on CORE ones.
- At wrap-up: update the tracker (section 8) and save the day's best answers to
  `interview-prep/day_N_notes.md` so they can be read aloud again later.

---

## 2. Your CV keywords — what interviewers will pick

Interviewers read the CV line and ask about the words in bold. Every keyword
below is taught on the day shown. **★ = most likely to be asked. Prepare these first.**

### The four CV lines for Multi-Mind

1. Built a **multi-tenant RAG SaaS** that turns an organization's own documents into a support chatbot in minutes, embeddable on any website with a **single script tag** and answering only from uploaded sources with **page-level citations**.
2. Engineered the platform on **FastAPI, Celery + Redis, Postgres, Qdrant, Clerk and Next.js**, serving **token-streaming Groq/Gemini LLMs**, **bge-small-en-v1.5 embeddings** and a **bge-reranker cross-encoder** behind a **swappable provider factory**.
3. **Two-stage retrieval** reranks **top-40 candidates to top-6**, validated by **194 passing tests** covering **adversarial cross-org isolation**.
4. Enforced **per-org metering** with **100/2K/10K monthly message caps** and **token-bucket rate limiting at 20 req/min per key**.

### Keyword map

| CV keyword | What you must be able to say | First question to expect | Day · Topic |
|---|---|---|---|
| ★ **RAG** | The model answers from the customer's documents that we search at question time; it is not retrained. | "What is RAG and why not fine-tuning?" | 1 · T1 |
| ★ **multi-tenant** | Many customers share one system; each sees only its own data. | "What does multi-tenant mean in your project?" | 1 · T1, 4 · T1 |
| **SaaS** | Customers sign up, pay monthly, use it in the browser; we run it. | "What makes this a SaaS and not a script?" | 1 · T1 |
| **"in minutes"** | Upload → background ingestion → status turns ready → chat. | "What happens in those minutes?" | 2 · T1 |
| ★ **bge-small-en-v1.5 embeddings** | A small free model that turns text into 384 numbers; runs on our own machine. | "Why this embedding model? What is its dimension?" | 1 · T2 |
| ★ **Qdrant** | A vector database: stores vectors and finds the nearest ones fast, with filters. | "Why Qdrant? Why not pgvector, FAISS or Pinecone?" | 1 · T2 |
| ★ **page-level citations** | Page numbers are kept from extraction to chunk to prompt; the model copies `[file p.12]`. | "How do you produce citations?" | 1 · T3, 2 · T3 |
| ★ **answering only from uploaded sources** | Grounded prompt + fixed refusal sentence + no chunks means no LLM call. | "How do you stop hallucination?" | 2 · T3 |
| ★ **two-stage retrieval** | Search wide and cheap first, then rank carefully. | "Why two stages and not one?" | 2 · T2 |
| ★ **top-40 → top-6** | 40 gives recall; 6 fits the context and keeps noise out. | "Why 40 and 6? How would you tune them?" | 2 · T2 |
| ★ **cross-encoder (bge-reranker)** | Reads question and chunk together; slow but accurate. | "Bi-encoder vs cross-encoder?" | 2 · T2 |
| ★ **swappable provider factory** | Three contracts and one factory; changing the model is one `.env` line. | "Show me how you would add a new LLM." | 3 · T2 |
| **Groq / Gemini** | Gemini is the default; Groq is the automatic fallback when it fails. | "What happens if Gemini is down?" | 3 · T2 |
| ★ **token-streaming** | The answer is sent piece by piece with SSE so it feels fast. | "How does streaming work? Why SSE?" | 3 · T3 |
| ★ **FastAPI** | Python web framework: async, type hints, automatic validation. | "Why FastAPI and not Flask or Django?" | 3 · T3 |
| ★ **adversarial cross-org isolation** | Tests that attack the system: forged bot ID, forged org ID, empty scope. All return nothing. | "How do you prove customer A cannot read customer B?" | 4 · T1 |
| ★ **194 passing tests** | What is tested, why security tests were written first, and how they run without a server. | "What do your tests cover? Unit or integration?" | 4 · T1 |
| **Clerk** | A hosted login service; it gives us a signed token (JWT) that we verify. | "Why not build login yourself?" | 4 · T2 |
| ★ **Celery + Redis** | Heavy ingestion runs in a background worker; Redis is the queue. | "Why a queue? What if the worker dies?" | 4 · T3 |
| **Postgres** | The normal database: orgs, bots, documents, usage, subscriptions. | "What is in Postgres and what is in Qdrant? Why two databases?" | 4 · T1, 5 · T1 |
| ★ **per-org metering** | Count each message for the org, reserve before the work, refund on failure. | "100 requests arrive together at the cap. What happens?" | 5 · T1 |
| **100 / 2K / 10K caps** | Free, pro and business plans; the limit is read from the plan each time. | "What happens right after an upgrade?" | 5 · T1 |
| ★ **token-bucket rate limiting, 20 req/min per key** | A bucket of tokens that refills over time; each request takes one. | "Token bucket vs fixed window? Why per key?" | 5 · T1 |
| **single script tag** | One `<script>` adds a chat bubble and an iframe to any website. | "How does the widget work? Why an iframe?" | 5 · T2 |
| **Next.js** | The dashboard. Know what it does; details are one-line answers. | "What did you build in the frontend?" | 5 · T2 |

### CV skills that link to this project

| Skill on CV | The question it brings | Day · Topic |
|---|---|---|
| ★ **LangChain, LangGraph, LangSmith** | "Did you use LangChain here? **Why not?**" This project uses none of them: the pipeline is written by hand behind the provider layer. Prepare an honest answer: what LangChain would have given, what you gained by writing it yourself, and where you did use it. | 3 · T2 |
| **Docker** | "What runs in Docker?" (Qdrant and Redis in development.) | 1 · T1 |
| **PostgreSQL, Neon** | "Why Neon?" (hosted Postgres with a free tier.) | 4 · T1 |
| **Celery/Redis, FastAPI, JWT** (also in MATERIA) | "You used Celery in two projects. Compare them." Have one sentence for each project. | 4 · T3 |
| **Ollama failover** (MATERIA) vs **Groq fallback** (here) | "How is failover built?" Same idea in both: try the main model, on error try the second. | 3 · T2 |

### CV vs code — fix or prepare before the interview

These were checked against the repo. An interviewer who opens your GitHub will see the difference.

| CV says | The code says | What to do |
|---|---|---|
| `bge-reranker-v2-m3` cross-encoder | `bge-reranker-base` (`providers/rerank/bge_local.py`). v2-m3 was measured on CPU: 11.4 s for 7 chunks. Base did the same in 1.9 s, so it was chosen. | **Change the CV to `bge-reranker-base`**, or keep it and tell the story. The story is strong: "I measured it, it was about 6 times slower, so I changed the model." Taught on Day 2 · T2. |
| 194 passing tests | On this machine: **175 pass**, and `test_stripe_provider.py` cannot run because the `stripe` package is not installed in `.venv` (it is listed in `pyproject.toml`). | Install the project's dependencies and run `pytest` again before the interview. Quote the number you see. |
| "Postgre" | The database is called PostgreSQL (or Postgres). | Fix the spelling on the CV. |
| Groq/Gemini | Gemini is the default; Groq is the fallback. | Say it in that order when asked. |

---

## 3. Day-by-day plan

### Day 1 — The big picture and the foundations

**CV keywords today:** ★ RAG · ★ multi-tenant · SaaS · ★ bge-small-en-v1.5 embeddings · ★ Qdrant · ★ page-level citations (first half) · Docker

Files: `PLAN.md` §1, `backend/app/main.py`, `backend/app/providers/embeddings/bge_local.py`, `backend/app/core/chunking.py`, `LEARNING.md` (Vector Embeddings & Cosine Similarity, HNSW, Chunking & Overlap, Tokenization)

| Topic | You learn | Expect questions like | Code drill |
|---|---|---|---|
| **1. The project, your pitch and your CV lines** (CORE) | What RAG is and why it exists (the model does not know the customer's documents; fine-tuning is slow and costly). The two paths: **ingestion** (upload → parse → chunk → embed → store, once, in the background) and **chat** (question → embed → search → rerank → answer, must be fast). The parts: FastAPI, Postgres, Qdrant, Redis + Celery, Next.js, Clerk, Stripe. **Then we read the four CV lines one by one and you explain every bold word in one sentence.** | "Walk me through Multi-Mind." "What is RAG, in simple words?" "Why RAG and not fine-tuning?" "What does multi-tenant mean?" "Draw the architecture." | Draw the two paths as arrows and name the file for each step. |
| **2. Embeddings and vector search** (CORE) | An embedding turns text into a list of numbers (384 for bge-small) so that similar meaning gives nearby vectors. Cosine similarity. **Why bge-small-en-v1.5** (free, local, small, good enough) and what you lose (English only, 512-token limit). **Why Qdrant** and not pgvector, FAISS or Pinecone. HNSW: a fast, approximate way to find near vectors. Why queries and documents are embedded with different methods. | "Your CV says bge-small-en-v1.5. Why that model?" "What is an embedding?" "Cosine or dot product?" "Why Qdrant?" "What happens if you change the embedding model?" | Cosine similarity in 3 lines of numpy; top-3 nearest vectors. |
| **3. Chunking and tokens** (CORE) | Why we cut documents into pieces. 400 tokens per chunk, 80 overlap, model limit 512. Recursive splitting: paragraph → line → sentence → clause → word. What a token is and why 1 word ≠ 1 token. The small last chunk is merged. **Page numbers travel with every chunk — this is where page-level citations begin.** | "How did you choose the chunk size?" "Why overlap?" "What goes wrong if chunks are too big? Too small?" "A chunk crosses two pages. What does the citation say?" | A simple chunker with overlap (about 6 lines). |

**End of day you can:** give the 30-second pitch and the 2-minute pitch without notes, and explain each CV line in your own words.

### Day 2 — The RAG pipeline, end to end

**CV keywords today:** "in minutes" · ★ two-stage retrieval · ★ top-40 → top-6 · ★ cross-encoder (bge-reranker) · ★ answering only from uploaded sources · ★ page-level citations (second half)

Files: `backend/app/core/ingestion.py`, `backend/app/core/vectorstore.py`, `backend/app/core/retrieval.py`, `backend/app/providers/rerank/bge_local.py`, `backend/app/core/generation.py`, `backend/app/prompts/__init__.py`, `LEARNING.md` (Two-stage retrieval & rerankers, Grounded prompting & hallucination control)

| Topic | You learn | Expect questions like | Code drill |
|---|---|---|---|
| **1. Ingestion** (CORE) | extract → chunk → embed → upsert. Batches of 64, embed and store together, so memory stays flat. Point IDs are built from (org, bot, document, chunk number), so running ingestion twice overwrites and does not duplicate. This is called **idempotent** (safe to repeat). Scanned PDFs fail loudly. | "Your CV says a chatbot *in minutes*. What happens in those minutes?" "What if ingestion crashes halfway?" "How do you avoid duplicate chunks?" "How would you handle a 500-page PDF?" | The batch loop: embed a batch, upsert a batch. |
| **2. Two-stage retrieval and reranking** (CORE) | Search wide (top 40), rerank narrow (top 6). Stage 1 is a **bi-encoder**: fast, approximate, good at *recall* (the right chunk is somewhere in the 40). Stage 2 is a **cross-encoder**: reads question and chunk together, slow, good at *precision* (the right chunk is first). Why there is no score cut-off. The `noop` reranker proves the reranker is useful. **The reranker model story: v2-m3 took 11.4 s on CPU, base took 1.9 s, so base was chosen; the cost is that base is not multilingual.** | "Your CV says two-stage retrieval, top-40 to top-6. Why two stages?" "Bi-encoder vs cross-encoder?" "Why 40 and 6?" "Which reranker model and why?" "How do you know the reranker helps?" "What is hybrid search?" | `retrieve()`: embed query → top-40 → rerank → top-6. |
| **3. Grounded answers and citations** (CORE) | The prompt says: answer only from the context, cite source and page, say "I don't have that information" when the answer is not there. No chunks means no LLM call. Each chunk has a header like `[handbook.pdf p.12]` so the model copies the citation and does not invent it. Best chunk first ("lost in the middle"). Context limit 3,000 tokens, answer limit 800. | "Your CV says it answers *only from uploaded sources*. How do you guarantee that?" "What if the answer is not in the documents?" "How do page-level citations work?" "What is prompt injection?" | The grounded prompt and the `build_context` loop. |

**End of day you can:** follow one question from the user's keyboard to the cited answer, naming every step.

### Day 3 — Code day: write RAG yourself, then the chat path

**CV keywords today:** ★ swappable provider factory · Groq / Gemini · ★ token-streaming · ★ FastAPI · ★ LangChain / LangGraph / LangSmith ("why not?")

Files: section 4 of this file, `backend/app/cli.py`, `backend/app/providers/base.py`, `backend/app/providers/factory.py`, `backend/app/providers/llm/fallback.py`, `backend/app/core/chat.py`, `backend/app/api/chat.py`, `LEARNING.md` (Interfaces & Protocols, Factory Pattern, Server-Sent Events)

| Topic | You learn | Expect questions like | Code drill |
|---|---|---|---|
| **1. Basic RAG from scratch** (CORE, 50 min) | You write the whole basic RAG in one file from memory, run it on a small text file, then explain every line aloud. Then compare with the project: what does the real system add? | "Write a simple RAG pipeline." "What is missing in this code for production?" "Where is the slowest step?" "How would you test this?" | The whole of section 4. |
| **2. Provider layer** (CORE, 35 min) | Three contracts (LLM, embedder, reranker). The factory reads `.env` and returns the right one. Business code never imports a vendor SDK. Changing Gemini to Groq is one line in `.env`. Automatic fallback when the main LLM fails. Why changing the embedder needs re-embedding. **Why this was written by hand and not with LangChain: fewer hidden layers, full control of the prompt and the filter, easier to test; the cost is more code to write.** | "Your CV says *swappable provider factory*. Show me how you would add a new LLM." "Your skills list LangChain. Why is it not in this project?" "What is a Protocol in Python?" "What happens if Gemini is down?" | A small `Protocol` and a factory function with a dict. |
| **3. Chat API and streaming** (KNOW, 35 min) | **FastAPI**: why it fits (async, type hints, validation). One chat turn: check key → rate limit → reserve quota → retrieve → stream → save. **SSE** (Server-Sent Events) sends the answer piece by piece. Why SSE and not WebSockets. A short follow-up question gets the previous question added before search. Only the last 6 messages are sent again. Time-to-first-token. | "Your CV says *token-streaming*. How does it work?" "Why FastAPI?" "SSE vs WebSocket?" "How do you handle follow-ups like 'and the price?'" | An async generator that yields tokens, then a final event. |

**End of day you can:** write basic RAG on a whiteboard in 10 minutes and talk while writing.

### Day 4 — Making it multi-tenant and reliable

**CV keywords today:** ★ multi-tenant · ★ adversarial cross-org isolation · ★ 194 passing tests · Clerk · ★ Celery + Redis · Postgres / Neon

Files: `backend/app/core/vectorstore.py` (`search`, `_scope_filter`), `backend/tests/test_isolation.py`, `backend/app/security/clerk.py`, `backend/app/security/bot_key.py`, `backend/app/workers/ingest_tasks.py`, `LEARNING.md` (Multi-tenancy & payload-filter isolation, JWT & Clerk auth, Celery task queues, async/await)

| Topic | You learn | Expect questions like | Code drill |
|---|---|---|---|
| **1. Multi-tenancy, isolation and the tests** (CORE — your strongest story) | One Qdrant collection for all customers; every point is tagged with `org_id` and `chatbot_id`; every search **must** filter on both. The function signature makes an unfiltered search impossible to write. Why one collection and not one per customer. `org_id` comes from the server, never from the request body. **"Adversarial" means the tests attack the system: a forged bot ID from another org, a forged org ID, an empty scope, a delete aimed at another org's document. 13 isolation tests, written before the feature. They run against a real in-memory Qdrant, not a mock.** What the other test files cover (chat, limits, rate limit, bot key, widget, billing). What is in Postgres and what is in Qdrant. | "Your CV says *adversarial cross-org isolation*. What does adversarial mean here?" "How do you make sure customer A never sees customer B's data?" "194 tests: what do they cover? Unit or integration?" "One collection or one per tenant?" "What was the hardest design decision?" (STAR story) | The filter with two `must` conditions; one isolation test from memory. |
| **2. Authentication** (KNOW) | Two kinds of callers. Dashboard users log in with **Clerk** and send a **JWT** (a signed token); the server checks the signature and the issuer. Website visitors use a **public bot key**; the server looks up the org and bot from it. Why a public key is acceptable and what protects it. Why use Clerk and not build login yourself. | "Why Clerk?" "How does JWT verification work?" "Authentication vs authorization?" "Your widget key is public. Is that a security problem?" | Say the JWT verification steps in order. |
| **3. Celery, Redis and async** (KNOW) | Why ingestion runs in a worker and not in the API request. Broker, worker, task, retry. Document status: processing → ready / failed. Why retries are safe (idempotent IDs from Day 2). `async`/`await`: one thread, many waiting requests; why heavy CPU work blocks the event loop. Redis has two jobs here: the Celery queue and the rate limiter. | "Your CV says Celery + Redis. Why a queue?" "What if the worker dies in the middle?" "async vs threads vs processes?" "You used Celery in MATERIA too. What was different?" | A Celery task with retry (about 8 lines). |

**End of day you can:** tell the isolation story in 2 minutes: problem, decision, test, result.

### Day 5 — Limits, money, and thinking like an engineer

**CV keywords today:** ★ per-org metering · 100 / 2K / 10K caps · ★ token-bucket rate limiting, 20 req/min per key · single script tag · Next.js

Files: `backend/app/core/metering.py`, `backend/app/security/rate_limit.py`, `backend/tests/test_limits.py`, `backend/app/core/billing.py`, `backend/app/core/widget.py`, `LEARNING.md` (Rate limiting & metering, Idempotency, Stripe subscriptions & webhooks, Retrieval metrics & latency percentiles)

| Topic | You learn | Expect questions like | Code drill |
|---|---|---|---|
| **1. Metering and rate limiting** (CORE) | Plan cap per month (Postgres) vs rate limit per minute (Redis): two different protections. **Reserve before the work, refund on failure.** The **lost update** problem and why the count is done inside one SQL statement (`UPDATE ... RETURNING`). Caps: 100 / 2,000 / 10,000 messages; the limit is read from the plan every time, so an upgrade works at once. Token bucket: 20 per minute, burst 10, **per widget key**. Why the bucket maths runs inside Redis. If Redis is down, traffic still passes, because the money is protected in Postgres. | "Your CV says *per-org metering*. How do you count?" "100 requests arrive together at the cap. What happens?" "Token bucket at 20 req/min: explain the algorithm." "Token bucket vs fixed window?" "Why both a monthly cap and a rate limit?" | The atomic SQL update; the token bucket refill line. |
| **2. Billing and the widget** (KNOW, 25 min) | **Single script tag**: one `<script>` adds a chat bubble and an iframe, so the customer's CSS cannot break our chat. Stripe Checkout and the **webhook**: Stripe calls our server when a payment happens. Why we check the webhook signature. The same webhook can arrive twice; how we stay safe. The plan changes only from the webhook, never from the browser. The Next.js dashboard: what pages it has. | "Your CV says *embeddable with a single script tag*. How?" "Why an iframe?" "How do webhooks work?" "What if a webhook arrives twice?" | Say the webhook steps: verify → check duplicate → update plan. |
| **3. Evaluation, debugging and scaling** (CORE, 50 min) | How to measure a RAG system: Recall@k, MRR, groundedness, p50 / p95 latency, a small question set. How to debug a bad answer (chunking, retrieval, reranking or prompt?). Scaling: more tenants, bigger documents, more traffic. What you would add next: hybrid search, LLM query rewriting, caching. The honest limits in section 6. | "Your CV has no accuracy number for this project. How do you know it works?" "The bot gave a wrong answer. How do you debug it?" "How would this handle 10,000 customers?" "What would you do differently?" | Recall@k for a small list of (question, correct chunk) pairs. |

**End of day you can:** defend every design decision honestly, including the limits.

### Day 6 — Mock interview day

| Block | Time | What happens |
|---|---|---|
| **1. Full walkthrough** | 20 min | You give the 5-minute walkthrough. It is corrected, then you give it again. |
| **2. CV keyword round** | 20 min | I read your four CV lines and stop at every bold word: "explain this", "why this", "what else did you consider". All ★ keywords from section 2. |
| **3. Live coding** | 20 min | Write basic RAG from memory while explaining aloud. |
| **4. Mock interview** | 35 min | Mixed questions from Days 1-5 with follow-ups, scored like a real interview. |
| **5. Fix weak spots** | 20 min | Re-teach and re-ask the lowest-scoring topics from the tracker. |
| **6. Personal answers** | 10 min | "What exactly did you build?" "What was hardest?" "What did you learn?" "Do you have questions for us?" |
| **7. Cheat sheet** | 10 min | A one-page sheet: one line per CV keyword, the numbers, the honest limits. |

---

## 4. The basic RAG code to know by heart

This is the **whiteboard version**: small enough to write in 10 minutes. It is a
study version, separate from the project code. We run and test it together on Day 3.

```python
import numpy as np
from sentence_transformers import SentenceTransformer, CrossEncoder

embedder = SentenceTransformer("BAAI/bge-small-en-v1.5")   # text -> 384 numbers
reranker = CrossEncoder("BAAI/bge-reranker-base")          # scores (question, chunk)

# 1. CHUNK: cut the document into overlapping pieces
def chunk(text, size=400, overlap=80):
    words = text.split()
    step = size - overlap
    return [" ".join(words[i:i + size]) for i in range(0, len(words), step)]

# 2. EMBED + STORE: one vector per chunk (done once)
chunks = chunk(open("handbook.txt", encoding="utf-8").read())
index = embedder.encode(chunks, normalize_embeddings=True)  # shape (N, 384)

# 3. RETRIEVE: search wide, then rerank narrow
def retrieve(question, candidates=40, top_k=6):
    q = embedder.encode([question], normalize_embeddings=True)[0]
    scores = index @ q                           # cosine similarity
    wide = np.argsort(-scores)[:candidates]      # best 40 by vector search
    rerank_scores = reranker.predict([(question, chunks[i]) for i in wide])
    best = np.argsort(-rerank_scores)[:top_k]    # best 6 after reranking
    return [chunks[wide[i]] for i in best]

# 4. PROMPT + GENERATE: answer only from the context
def answer(question, llm):
    context = "\n\n".join(f"[chunk {n + 1}]\n{c}" for n, c in enumerate(retrieve(question)))
    prompt = (
        "Answer ONLY from the context below and cite the chunk you used.\n"
        "If the answer is not in the context, say: I don't have that information.\n\n"
        f"Context:\n{context}\n\nQuestion: {question}"
    )
    return llm(prompt)   # llm = any function that sends a prompt to a model
```

**What the real project adds on top of this** (say these when asked "what is missing?"):

| Whiteboard version | Real project | Why |
|---|---|---|
| counts words | counts tokens with the model's own tokenizer | the model limit is in tokens |
| cuts every N words | recursive split on paragraphs and sentences | does not cut a fact in half |
| numpy array in memory | Qdrant with an HNSW index | fast on millions of vectors, survives restart |
| no filter | mandatory `org_id` + `chatbot_id` filter | tenant isolation |
| one big `encode` | batches of 64, embed and store together | flat memory, safe retry |
| `[chunk 1]` | `[handbook.pdf p.12]` | a citation a human can check |
| returns a string | streams tokens (SSE) | feels fast |
| one model, hard-coded | provider factory + fallback | swap by config |
| no errors | typed errors, timeouts, logging | production |

---

## 5. Numbers to know by heart

All of these come from the code, not from the early plan. (`PLAN.md` says
"~600 tokens, 15% overlap"; the code that was built uses 400 and 80. Say the code numbers.)
**On CV** marks the numbers an interviewer can read on your CV.

| Number | Meaning | Where |
|---|---|---|
| 384 | vector size of `bge-small-en-v1.5` | embedder |
| 512 | max tokens the embedding model reads | embedder |
| 400 / 80 | chunk size / overlap in tokens (20%) | `core/chunking.py` |
| 64 | chunks embedded and stored per batch | `core/ingestion.py` |
| **40 → 6** (on CV) | vector search candidates → chunks after reranking | `core/retrieval.py` |
| 11.4 s vs 1.9 s | reranking 7 chunks on CPU: v2-m3 vs base (why base was chosen) | `providers/rerank/bge_local.py` |
| 3,000 / 800 | context limit / answer limit in tokens | `core/generation.py` |
| 6 | earlier messages sent again with each question | `config.py` |
| **20** / 10 (20 on CV) | rate limit per minute / burst, per widget key | `config.py` |
| **100 / 2,000 / 10,000** (on CV) | messages per month: free / pro / business | `db/tables.py` |
| 1 / 5 / 20 | chatbots allowed: free / pro / business | `db/tables.py` |
| 5 / 100 / 1,000 | documents allowed: free / pro / business | `db/tables.py` |
| **194** (on CV) | tests. Today 175 pass here and one file cannot run; see section 2 | `backend/tests/` |
| 13 | isolation tests in `test_isolation.py` | `backend/tests/` |

---

## 6. Honest limits (say these before the interviewer finds them)

- **No measured quality numbers yet.** There is no evaluation set in the repo, so
  do not quote a Recall or accuracy number. Say how you *would* measure it (Day 5).
  Your other CV entries have measured numbers; an interviewer will notice this one does not.
- **Not deployed yet.** Phase 7 (deploy) is not done. It runs locally with Docker.
- **Stripe is in test mode.** The full flow works with test cards; no real money.
- **The reranker is English/Chinese only** (`bge-reranker-base`). The multilingual model was too slow on CPU.
- **Token counts for the LLM are estimates** (about 4 characters per token). Nothing is billed on them.
- **Follow-up handling is a simple rule**, not an LLM rewrite. It is cheap; it is not perfect.
- **Dense search only.** No keyword (hybrid) search yet, so exact codes and names can be missed.
- **Scanned PDFs are rejected.** There is no OCR.

---

## 7. What we skip (one-line answers only)

Docker and docker-compose details, Alembic migration internals, pre-commit and
linting, SQLAlchemy session internals, HNSW parameter tuning, Stripe customer
portal details, the dashboard design system (tokens, colours, fonts), Next.js and
React details, GSAP and animation.

---

## 8. Progress tracker

Filled in at the end of each session.

| Day | Date | Topic 1 | Topic 2 | Topic 3 | CV keywords still weak | Code drills done | English phrases to practise |
|---|---|---|---|---|---|---|---|
| 1 |  | /5 | /5 | /5 |  |  |  |
| 2 |  | /5 | /5 | /5 |  |  |  |
| 3 |  | /5 | /5 | /5 |  |  |  |
| 4 |  | /5 | /5 | /5 |  |  |  |
| 5 |  | /5 | /5 | /5 |  |  |  |
| 6 |  | mock: /5 | CV round: /5 | coding: /5 |  |  |  |

---

## 9. Daily extra (15 minutes, optional)

- Re-read yesterday's `day_N_notes.md` aloud once.
- Read your four CV lines aloud and say one sentence for each bold word.
- From Day 3 on, write the section 4 code from memory on paper once a day.
- Record your 2-minute pitch once a day and listen to it.
