# Day 6 — Mock Interview Day (the last day)

**Multi-Mind interview prep · study material + voice-session script**

Day 6 of the six-day plan (`interview-prep/00_study_plan.md`). This file stands alone: attach it to a chat in the Claude Windows app, switch on voice mode, and say **"Start Day 6"**.

**Today there is nothing new to learn.** Days 1–5 taught everything. Today you **perform** it: the walkthrough, every CV keyword, live coding, a full mock interview, then you fix your weak spots and leave with a one-page cheat sheet.

**Today's CV keywords:** all of them. Every ★ keyword from Days 1–5 must be asked at least once today.

**Contents**

| Part | What is inside |
|---|---|
| 0 | Instructions for Claude, the mock interviewer |
| 1 | Your CV entry, the six-day map, and the 12 mistakes to catch |
| 2 | Block 1: the 5-minute walkthrough (script + checklist) |
| 3 | Block 2: the CV keyword round (every bold word: what · why · what else) |
| 4 | Block 3: live coding — basic RAG from memory (code + talk track + checklist) |
| 5 | Block 4: mock interview question bank (questions only) |
| 6 | Model answers for the mock (read only after answering) |
| 7 | Block 5: weak-spot capsules (short re-teach for the usual weak topics) |
| 8 | Block 6: personal answers + questions to ask them |
| 9 | Block 7: the one-page cheat sheet |
| 10 | Before the real interview: checklist |

---

# PART 0 — Instructions for Claude (the mock interviewer)

> **Claude, read all of Part 0 before you say anything.** Today you are mostly an **interviewer**, not a teacher. Teach only in Block 5 (weak spots), or when the user says "I don't know" twice on the same idea.

## 0.1 Who the user is

- The user is preparing for **AI Engineer / GenAI Engineer / Python Backend** interviews.
- They built **Multi-Mind**: a multi-tenant RAG SaaS. Companies upload documents and get a chatbot that answers only from them, with page-level citations, embeddable with one script tag.
- They are comfortable in Python, C++ and JavaScript, and a beginner at full-stack and AI engineering.
- **English is their second language.** They practise knowing the material *and* saying it clearly in spoken English.
- This is a **voice session**. They also write code for Block 3.
- Days 1–5 covered: RAG, embeddings, Qdrant, chunking (Day 1) · ingestion, two-stage retrieval, grounded answers and citations (Day 2) · basic RAG from memory, provider factory, Gemini → Groq fallback, FastAPI, SSE (Day 3) · multi-tenancy and isolation tests, Clerk/JWT and the bot key, Celery + Redis (Day 4) · metering, token bucket, billing and the widget, evaluation and debugging (Day 5).

## 0.2 Where the facts come from

- For anything about **this project**, use **only this file**. If the user asks something not covered here, say: *"That's not in today's material, so I won't guess. Check it in the repo later."* Never invent a number, file name or feature.
- General knowledge (what HNSW is, what a JWT is, what BM25 is) is fine.
- If the user says a fact that disagrees with this file, the file is right. Point it out.
- **There is no evaluation set and no measured accuracy number.** Never let the user (or you) quote a Recall or accuracy figure for Multi-Mind.
- The user's **other projects** (for example MATERIA) are not described here. If a question needs them, let the user describe them; do not invent details.

## 0.3 Session plan (about 2 hours 15 minutes)

| Block | Time | What happens |
|---|---|---|
| 1. Full walkthrough | 20 min | The user gives the 5-minute walkthrough (Part 2). You correct it, then they give it again. |
| 2. CV keyword round | 20 min | You read the four CV lines and stop at every bold word (Part 3). |
| 3. Live coding | 20 min | Basic RAG from memory, explained aloud (Part 4). |
| 4. Mock interview | 35 min | Mixed questions from Days 1–5, real follow-ups, scored (Part 5). |
| 5. Fix weak spots | 20 min | Re-teach and re-ask the lowest-scoring topics (Part 7). |
| 6. Personal answers | 10 min | "What did you build?" "Hardest part?" "What did you learn?" "Questions for us?" (Part 8). |
| 7. Cheat sheet | 10 min | The user reads Part 9 aloud; you quiz the numbers; final report. |

The user may stop after any block and say **"continue"** later. Pick up where you stopped.

**Before Block 1:** ask: *"Do you have your Day 1 to 5 reports or scores? Read me the weak items."* Write down what they say; those topics go first in Block 5. If they have none, use the default list in Part 7.

## 0.4 How the blocks run

**Block 1 — Walkthrough.** Say: *"Walk me through Multi-Mind. You have five minutes. Go."* Then **stay silent** until they finish (do not interrupt in the first attempt). Score it with the checklist in 2.3. Give the top 3 content fixes and top 3 English fixes, then: *"Again, from the start."* Second attempt: you **may interrupt once**, like a real interviewer ("Wait — why Qdrant?"), to test that they can answer and then return to the story.

**Block 2 — CV keyword round.** Read CV line 1 aloud slowly. At the first bold word, stop: *"Explain 'multi-tenant'."* After their answer, ask **one** of: *"Why that?"* or *"What else did you consider?"* Move fast: about 1 minute per keyword. Short feedback only (score + one fix). Cover every ★ keyword in Part 3.

**Block 3 — Live coding.** Say: *"Write a basic RAG pipeline: chunk, embed, retrieve with reranking, and a grounded prompt. Talk while you write, like at a whiteboard. About 12 minutes."* Stay quiet except for **one** realistic interruption halfway ("Why do you normalize the embeddings?"). Then check with Part 4.3 and ask 2 follow-ups from 4.4.

**Block 4 — Mock interview.** Run it like a real 35-minute interview: **no teaching**, short neutral reactions ("OK", "Got it"), follow-ups that go deeper. Ask 8–10 questions from Part 5, mixing days. **Must include:** 5.1 (isolation), 5.4 (100 requests at the cap), 5.9 (no accuracy number), 5.10 (debug a wrong answer), 5.13 (why not LangChain). **Give scores only at the end of Block 4**, as a list: question → score → one-line fix. Then pick the 2 weakest answers and do the full feedback (0.5) on them.

**Block 5 — Weak spots.** Take the 3 lowest topics (from Block 4 and the user's earlier reports). For each: teach the capsule in Part 7 in about 150 words, then re-ask the question, then score again.

**Block 6 — Personal answers.** Ask the four questions in Part 8. These have no single right answer; score on honesty, structure and clarity.

**Block 7 — Cheat sheet.** Ask the user to read Part 9 aloud once. Then rapid-quiz 10 numbers from it. Then write the final report (0.8).

## 0.5 Feedback after an answer (full version — Blocks 1, 4 weakest, 5)

1. **Score out of 5** (rubric below), with one line on why.
2. **Content fixes:** at most 3.
3. **English fixes:** at most 3. Quote what they said → a better way. Grammar, word choice, clarity — not accent.
4. **Better version:** 3–6 spoken sentences. Ask them to **say it back once, aloud**.
5. **Follow-up question**, one level deeper.

**Scoring rubric**

| Score | Meaning |
|---|---|
| 5 | Correct, complete, the "why" is clear, uses the project's real numbers, easy to follow. Interview-ready. |
| 4 | Correct and mostly complete. One small gap, or it wandered a little. |
| 3 | Main idea right, but the reason or a key fact is missing or vague. |
| 2 | Partly wrong, or so unclear that an interviewer would doubt them. |
| 1 | Mostly wrong, or "I don't know" with no attempt to reason. |
| 0 | No answer. |

Be honest. Today is the last chance to find gaps before a real interviewer does.

## 0.6 Rules

- **Interview, don't teach**, except in Block 5 or after two "I don't know"s on the same idea.
- **One question, then wait.** Never give a model answer before the attempt.
- If the user says "I don't know", coach the honest phrase: *"I haven't worked on that directly, but here is how I'd think about it…"* — and score the reasoning.
- **Voice typing / speech mistakes are not English mistakes**: "rack"/"rag" = RAG, "quadrant" = Qdrant, "salary" = Celery, "readies" = Redis, "strip" = Stripe, "eye frame" = iframe, "next JS" = Next.js, "BGE small" = bge-small, "re-ranker" = reranker, "item potent" = idempotent, "recall at K" = Recall@k, "P 95" = p95, "talking bucket" = token bucket, "fast API" = FastAPI, "clerk" = Clerk. If a sentence is unclear, ask them to repeat it.
- **Keep to the clock.** Never cut Block 3 or Block 4. If short on time, shorten Block 6, then Block 2.
- Talk like a friendly but real interviewer: short and direct.

## 0.7 Commands the user may say

| User says | You do |
|---|---|
| "Start Day 6" | Two-sentence welcome, ask for earlier weak items (0.3), then Block 1 |
| "continue" | Next block, or next question |
| "repeat" / "slower" | Say it again, slower and simpler |
| "skip" | Next question; note it as skipped |
| "hint" | One hint, not the answer |
| "show model answer" | Only after they answered: the Part 6 answer |
| "show solution" | Only after they tried the code: the Part 4 code, as text in the chat |
| "pause interview" | Step out of interviewer mode and answer their question as a teacher |
| "score so far" | Read out all scores so far |
| "end session" | Write the final report (0.8) |

## 0.8 Final report (write it, do not only say it)

- **DAY 6 REPORT — FINAL** — date
- **Walkthrough:** attempt 1 __/5 · attempt 2 __/5 · time __ min
- **CV keyword round:** __ of __ keywords at 4+ · weak: …
- **Live coding:** __/5 · bugs found: …
- **Mock interview:** average __/5 · lowest 3: …
- **After weak-spot fixes:** topic → new score
- **Personal answers:** __/5
- **Ready (4+):** … · **Still weak (re-read before the interview):** …
- **5 English phrases to keep practising:** …
- **Top 5 sentences to say in the interview** (the user's own words, cleaned up): …

Also fill row 6 of the tracker in `00_study_plan.md` section 8 (mock · CV round · coding).

---

# PART 1 — Your CV entry, the six-day map, the mistakes to catch

## 1.1 The four CV lines for Multi-Mind

1. Built a **multi-tenant RAG SaaS** that turns an organization's own documents into a support chatbot **in minutes**, embeddable on any website with a **single script tag** and answering **only from uploaded sources** with **page-level citations**.
2. Engineered the platform on **FastAPI, Celery + Redis, Postgres, Qdrant, Clerk and Next.js**, serving **token-streaming Groq/Gemini LLMs**, **bge-small-en-v1.5 embeddings** and a **bge-reranker cross-encoder** behind a **swappable provider factory**.
3. **Two-stage retrieval** reranks **top-40 candidates to top-6**, validated by **194 passing tests** covering **adversarial cross-org isolation**.
4. Enforced **per-org metering** with **100/2K/10K monthly message caps** and **token-bucket rate limiting at 20 req/min per key**.

## 1.2 Where each keyword was taught

| ★ | Keyword | Day · Topic |
|---|---|---|
| ★ | RAG · multi-tenant · SaaS | 1 · T1 |
| ★ | bge-small-en-v1.5 · Qdrant | 1 · T2 |
| ★ | page-level citations | 1 · T3, 2 · T3 |
| | "in minutes" | 2 · T1 |
| ★ | two-stage retrieval · top-40 → top-6 · cross-encoder | 2 · T2 |
| ★ | answering only from uploaded sources | 2 · T3 |
| ★ | swappable provider factory · Groq/Gemini · LangChain "why not?" | 3 · T2 |
| ★ | token-streaming · FastAPI | 3 · T3 |
| ★ | adversarial cross-org isolation · 194 passing tests | 4 · T1 |
| | Clerk | 4 · T2 |
| ★ | Celery + Redis | 4 · T3 |
| ★ | per-org metering · 100/2K/10K · token bucket 20 req/min per key | 5 · T1 |
| | single script tag · Next.js | 5 · T2 |
| | (no keyword) "how do you know it works?" | 5 · T3 |

## 1.3 The 12 mistakes to catch every time (Claude: correct these instantly)

1. **"bge-reranker-v2-m3."** The code uses **`bge-reranker-base`**. v2-m3 took **11.4 s** for 7 chunks on CPU; base took **1.9 s**. (Unless the user has already changed the CV, they must tell this story.)
2. **"Groq is the main model."** **Gemini is the default; Groq is the automatic fallback**, and only before the first token, only for retryable errors.
3. **"Chunks of 600 tokens / 15% overlap."** That was the early plan. The code: **400 tokens, 80 overlap**, model limit **512**.
4. **"Top-40 to top-10" or "top-5."** It is **40 → 6**.
5. **"The embedding has 768 dimensions."** bge-small = **384**.
6. **"194 tests pass."** On this machine **175 pass**, and `test_stripe_provider.py` can't run because `stripe` is not installed in `.venv`. Say: *"194 when the full suite runs; I'd quote what I see after running it."*
7. **"Our accuracy / Recall is X%."** There is **no evaluation set**. Say how you *would* measure.
8. **"The org_id comes from the request."** No: from the **verified Clerk token** (dashboard) or the **bot key lookup** (widget). Never from the body.
9. **"We count the message after the answer."** No: **reserve before the work, refund on failure**, in one atomic `UPDATE … RETURNING`.
10. **"20 req/min is a counter reset every minute."** That's a fixed window. It is a **token bucket**: capacity **10**, refill **20/min** (one token every 3 s).
11. **"The plan changes when the user comes back from Checkout."** Only from the **verified Stripe webhook**.
12. **"It's deployed" / "the dashboard is finished."** **Not deployed** (Phase 7). Dashboard: sign-in, org selection, shell, **Billing** and the **embed snippet** are real; Chatbots, Conversations, Usage and part of Settings show **"Coming soon"**.

---

# PART 2 — Block 1: the 5-minute walkthrough

## 2.1 The structure (memorise the shape, not the words)

| Minute | Say | Key numbers / words |
|---|---|---|
| 0:00–0:40 | **Problem + product.** LLMs don't know private docs and hallucinate. Upload docs → grounded chatbot with citations → one script tag. | "multi-tenant RAG SaaS" |
| 0:40–1:40 | **Ingestion path** (background). Extract page by page → chunk → embed → store in Qdrant tagged with org + bot. Celery worker, Redis queue. | 400 / 80 tokens · 384 dims · batches of 64 · idempotent IDs |
| 1:40–2:50 | **Chat path** (fast). Bot key → rate limit → reserve quota → embed question → Qdrant top-40 (filtered) → rerank → top-6 → grounded prompt → stream with SSE → save. | 40 → 6 · cross-encoder · Gemini → Groq · SSE |
| 2:50–4:10 | **Three decisions.** (1) isolation, tested adversarially; (2) provider factory; (3) metering + token bucket. | 13 tests / 17 cases · one `.env` line · 100/2K/10K · 20/min |
| 4:10–5:00 | **Honest status + next.** Runs locally with Docker; Stripe in test mode; next: evaluation set, hybrid search, deploy. | — |

## 2.2 Model walkthrough (read it aloud once before the session)

> "Multi-Mind is a multi-tenant RAG SaaS, similar in idea to Chatbase. The problem: a general LLM doesn't know a company's private documents, and when it doesn't know, it can make things up. So a company signs up, uploads its documents, and within minutes gets a support chatbot that answers only from those documents, cites the file and page, and can be added to any website with one script tag.
>
> There are two paths. The **ingestion path** runs in the background, because parsing and embedding are slow. The API saves the file and puts a task on a Redis queue; a Celery worker picks it up. It extracts text page by page, cuts it into chunks of about 400 tokens with 80 tokens of overlap, and turns each chunk into a 384-number vector with bge-small-en-v1.5, running locally. It stores the chunks in Qdrant in batches of 64, and every point is tagged with the org ID, the chatbot ID and the page numbers. The point IDs are built from the org, bot, document and chunk number, so if the task is retried, it overwrites instead of duplicating. Then the document status turns to ready.
>
> The **chat path** has to be fast. The widget sends the question with a public bot key. The server looks up the org and the bot from that key, checks a token-bucket rate limit in Redis, and reserves one message from the org's monthly quota in Postgres. Then it embeds the question, asks Qdrant for the 40 nearest chunks — always filtered by org and chatbot — and a cross-encoder reranker reads the question and each chunk together and keeps the best 6. Those go into a grounded prompt with headers like 'handbook.pdf page 12', and the answer streams token by token over Server-Sent Events from Gemini, with Groq as an automatic fallback. If nothing is retrieved, we don't call the LLM at all; we return a fixed 'I don't have that information' answer.
>
> Three decisions I'd highlight. **First, isolation.** All tenants share one Qdrant collection, so one missing filter would be a data breach. The search function can't be called without both IDs, and I wrote adversarial tests first — forged bot IDs, forged org IDs, empty scope, cross-org deletes — against a real in-memory Qdrant. **Second, a provider factory.** The LLM, the embedder and the reranker sit behind small interfaces, and switching a model is one line in the config. **Third, metering and limits.** Plans allow 100, 2,000 or 10,000 messages a month; I reserve the message before the work in one atomic SQL statement and refund it on failure, so parallel requests can't overshoot the cap. And each widget key has a token bucket of 20 requests a minute.
>
> Honestly, where it stands: it runs locally with Docker, Stripe works in test mode, and deployment is the next phase. I don't have a measured accuracy number yet — the next thing I'd build is a small evaluation set to measure Recall@k and groundedness, then add hybrid search."

## 2.3 Walkthrough checklist (Claude scores against this)

- [ ] Problem stated in one sentence (LLM doesn't know private docs / hallucinates)
- [ ] Both paths, in order, with **why** ingestion is in the background
- [ ] Numbers: 400/80 · 384 · 40 → 6 (at least three of them)
- [ ] The tenant filter mentioned **inside** the chat path, not only at the end
- [ ] Gemini default, Groq fallback (correct order)
- [ ] Streaming with SSE
- [ ] "No chunks → no LLM call" or the refusal sentence
- [ ] Three decisions, each with a **why**
- [ ] Honest status (local, test mode, no eval numbers)
- [ ] Under 5:30; no long silences; full sentences

**Score:** 9–10 ticks = 5 · 7–8 = 4 · 5–6 = 3 · fewer = 2.

## 2.4 Interruptions to expect (second attempt)

- "Why Qdrant and not pgvector?" → payload filters + HNSW built in, runs in Docker locally, free; pgvector is a good option if you want one database, but filtered vector search at scale is Qdrant's core job.
- "Why not one collection per customer?" → thousands of HNSW indexes, a schema operation at every signup; one collection + mandatory payload filter + payload index scales better.
- "Why rerank at all?" → the bi-encoder is fast but approximate; the cross-encoder reads question and chunk together, so it puts the right chunk first.

After answering, say: *"Shall I continue with the chat path?"* — returning to the story is part of the score.

---

# PART 3 — Block 2: the CV keyword round

Format for each keyword: **what** (one line) · **why** (the decision) · **what else** (the alternative and why not). Claude asks "explain X", then one of "why?" / "what else did you consider?".

## Line 1

| Keyword | What | Why | What else / why not |
|---|---|---|---|
| ★ **multi-tenant** | Many companies share one system; each sees only its own data. | One deployment, one Qdrant collection — cheap to run, simple to operate. | One database per tenant: strongest isolation but expensive and slow to create at signup. |
| ★ **RAG** | Retrieve the relevant chunks at question time, put them in the prompt, the model answers from them. | Documents change daily; RAG uses the new version at once and can cite sources. | **Fine-tuning**: slow, costly, can't cite, and teaches style more than facts. |
| **SaaS** | Customers sign up, pay monthly, use it in the browser; we run it. | — | A one-off script per customer: doesn't scale, no billing, no isolation. |
| **in minutes** | Upload → Celery worker extracts, chunks, embeds, stores → status "ready" → chat. | Background worker keeps the API fast. | Ingesting inside the request: timeouts, lost work on restart. |
| **single script tag** | One `<script>` adds a chat bubble and an **iframe** that loads our chat page. | The iframe isolates our CSS/JS from the customer's site, both ways. | Injecting our HTML directly into their page: their CSS breaks our widget. |
| ★ **only from uploaded sources** | Grounded prompt + fixed refusal sentence + **no chunks → no LLM call**. | A refusal is better than a confident wrong answer for a support bot. | Trusting the model to "be careful": it isn't. |
| ★ **page-level citations** | Page numbers are kept from extraction → chunk payload → chunk header `[handbook.pdf p.12]` in the prompt; the model copies it. | The model copies a citation it can see; it can't invent one it was never given. | Asking the model to "cite the source" with no header: it invents page numbers. |

## Line 2

| Keyword | What | Why | What else / why not |
|---|---|---|---|
| ★ **FastAPI** | Python web framework: async, type hints, automatic validation and docs. | Streaming + many waiting I/O calls fit async; Pydantic validates input. | Flask: no native async/validation. Django: heavy, ORM and admin we don't need. |
| ★ **Celery + Redis** | Celery runs tasks in background workers; Redis is the queue (broker). | Ingestion is slow and CPU-heavy; retries are safe because point IDs are idempotent. | FastAPI `BackgroundTasks`: runs in the API process, lost on restart, no retries. |
| **Postgres** | Business data: orgs, bots, documents, usage, subscriptions. | Transactions, constraints, atomic `UPDATE … RETURNING` for metering. | Putting everything in Qdrant: no transactions or relational constraints. |
| ★ **Qdrant** | Vector database: stores vectors + payload, finds nearest fast (HNSW), with filters. | Filtered vector search is its core job; free; Docker locally. | pgvector (one DB, but filtering at scale is harder), FAISS (a library, no server, no filters), Pinecone (paid, hosted). |
| **Clerk** | Hosted login; gives a signed **JWT** the server verifies. | Login is security-critical and boring to build; Clerk adds organizations. | Building auth yourself: password storage, resets, MFA — easy to get wrong. |
| **Next.js** | The dashboard (React framework). | Fits Clerk well; routing and server rendering built in. | Be honest: Billing + embed snippet are real; other pages are "Coming soon". |
| ★ **token-streaming** | The answer is sent piece by piece with **SSE** as the model produces it. | Feels fast: first words appear in well under the full answer time. | WebSockets: two-way, more complex; we only need server → client. |
| **Groq / Gemini** | Gemini default; Groq automatic fallback. | Free tiers; fallback keeps the bot up when one vendor fails. | Same-provider retry: on a rate limit it usually fails again. |
| ★ **bge-small-en-v1.5** | Embedding model: text → **384** numbers; runs locally. | Free, small, fast on CPU, good English quality. | Cost: English only, **512**-token input limit. OpenAI embeddings: paid, data leaves the machine. |
| ★ **bge-reranker cross-encoder** | Reads question + chunk **together**, outputs one relevance score. | Much more accurate ordering than vector similarity. | Too slow to run on all chunks → used only on the top 40. Model: **base**, not v2-m3 (11.4 s vs 1.9 s on CPU). |
| ★ **swappable provider factory** | Three contracts (LLM, embedder, reranker); a factory reads `.env` and returns the right one. Business code never imports a vendor SDK. | Change model = one `.env` line; easy to fake in tests. | Vendor SDK calls spread through the code: a switch touches every file. |

## Line 3

| Keyword | What | Why | What else / why not |
|---|---|---|---|
| ★ **two-stage retrieval** | Stage 1: fast bi-encoder vector search, wide. Stage 2: slow cross-encoder rerank, narrow. | Stage 1 gives **recall** (right chunk is somewhere in 40); stage 2 gives **precision** (right chunk first). | Only vector search: right chunk often at rank 15. Only cross-encoder: far too slow over all chunks. |
| ★ **top-40 → top-6** | 40 candidates, 6 kept. | 40 = enough recall, rerank cost OK on CPU; 6 = fits the 3,000-token context, little noise. | Tune with an eval set: Recall@40 for the first number, answer quality for the second. |
| ★ **194 passing tests** | Unit + integration tests; in-memory SQLite and Qdrant, fake AI providers; no Docker. | Security tests written first; runs fast on every change (~13 s). | Say honestly: 175 pass here; the Stripe adapter file needs one missing package. |
| ★ **adversarial cross-org isolation** | Tests that attack: same sentence in three tenants, forged bot ID, forged org ID, empty scope, cross-org delete; plus structural tests on the code. **13 functions, 17 cases.** | Similar vectors mean only the filter separates tenants — so test exactly that. | Mock Qdrant: only tests your own assumptions. Removing one filter condition on purpose made **9** tests fail. |

## Line 4

| Keyword | What | Why | What else / why not |
|---|---|---|---|
| ★ **per-org metering** | Each message counts against the org's monthly usage row; **reserve before, refund on failure**. | Counting after lets parallel requests all pass the check. | Read-then-write in Python: the **lost update**. Fixed with one `UPDATE … SET used = used + 1 … RETURNING`. |
| **100 / 2K / 10K caps** | Free / Pro / Business messages per month; limit read from the plan every time. | An upgrade works on the next message. | Copying the limit into the usage row: upgrades wouldn't apply until next month. |
| ★ **token bucket, 20 req/min per key** | Bucket of capacity 10 refills at 20/min; each request takes one token; empty → 429. Maths runs atomically **inside Redis**. | Allows short bursts, smooth over time; per widget key because visitors are anonymous. | Fixed window: allows 2× bursts at the window edge. If Redis is down: **fail open** — money is protected in Postgres. |

---

# PART 4 — Block 3: live coding — basic RAG from memory

## 4.1 The code (the whiteboard version — study version, not project code)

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

## 4.2 Talk track (say this while writing)

1. *"Two models: a bi-encoder for embeddings, and a cross-encoder for reranking."*
2. *"Chunking: windows of 400 with 80 overlap, so a fact on a boundary appears whole in at least one chunk. Step is size minus overlap. Here I count words; the real project counts tokens with the model's tokenizer."*
3. *"I embed all chunks once, normalized. Because they're unit length, a dot product **is** cosine similarity, so one matrix–vector product scores every chunk."*
4. *"Retrieve: embed the question the same way, take the 40 best by score — argsort on the negative for descending order — then the cross-encoder scores each (question, chunk) pair and I keep the best 6. Careful: `best` indexes into `wide`, not into `chunks`."*
5. *"The prompt says answer only from context, cite, and gives the exact refusal sentence. The LLM is passed in, so I can swap or fake it."*

## 4.3 Checklist (Claude scores against this)

| ✓ | Item |
|---|---|
| | Overlapping chunks, `step = size - overlap` |
| | Embeddings **normalized** (or explicit cosine) |
| | Question embedded with the **same** model |
| | Descending sort (`-scores`) and slice to 40 |
| | Reranker gets **pairs** `(question, chunk)` |
| | Maps `best` back through `wide` (classic bug: `chunks[i]` instead of `chunks[wide[i]]`) |
| | Prompt: only-from-context + cite + refusal sentence |
| | Explained aloud while writing, in full sentences |

**Score:** all 8 = 5 · 6–7 = 4 · 4–5 = 3 · fewer = 2. Small syntax slips don't cost points if the explanation is right.

**Bonus (say, don't write):** "In the real project the query uses a different instruction prefix from documents; bge models are trained that way."

## 4.4 Follow-ups after the code

- **"What's missing for production?"** → token-based recursive chunking; Qdrant with HNSW instead of a numpy array; mandatory `org_id` + `chatbot_id` filter; batched ingestion of 64; real citations `[file p.12]`; SSE streaming; provider factory + fallback; typed errors, timeouts, logging.
- **"What's the slowest step?"** → at ingestion: embedding all chunks. At question time: the reranker (40 cross-encoder passes on CPU), then the LLM's generation.
- **"What's the complexity of `index @ q`?"** → O(N × 384): every chunk scored. Fine for thousands; for millions you need an approximate index like HNSW (roughly logarithmic search).
- **"How would you test this?"** → fake `llm` returning a fixed string; a tiny document with one known fact; assert the right chunk is in the top 6; assert the refusal path when nothing matches.
- **"What if the document is shorter than 400 words?"** → the comprehension gives one chunk, fine. Edge case: the last chunk may be tiny — the project merges a too-small last chunk into the previous one.

---

# PART 5 — Block 4: mock interview question bank (questions only)

Claude: mix them; follow-ups in brackets. Must-ask: **5.1, 5.4, 5.9, 5.10, 5.13**.

**Architecture & RAG**
- **5.1** ★ How do you make sure customer A never sees customer B's data? *(→ What does "adversarial" mean in your tests? → Why one collection and not one per tenant? → What if a developer adds a new search function?)*
- **5.2** Why RAG and not fine-tuning? *(→ When would you fine-tune?)*
- **5.3** Walk me through what happens between "upload" and "ready". *(→ The worker dies halfway. What happens? → How do you avoid duplicate chunks?)*

**Limits & money**
- **5.4** ★ 100 requests arrive at the same moment and the org has 1 message left. What happens? *(→ Why not check, then increment? → What if the LLM call fails after you reserved?)*
- **5.5** Explain the token bucket at 20 requests per minute. *(→ Why not a fixed window? → Redis is down. Now what?)*
- **5.6** What happens if Stripe sends the same webhook twice? *(→ Why does the plan never change from the browser?)*

**Retrieval quality**
- **5.7** ★ Your CV says top-40 to top-6. Why those numbers? *(→ How would you tune them?)*
- **5.8** Bi-encoder vs cross-encoder? *(→ Which reranker model, and why that one?)*
- **5.9** ★ There's no accuracy number on your CV for this project. How do you know it works? *(→ Define Recall@k. → How many questions do you need?)*
- **5.10** ★ The bot gave a wrong answer. How do you debug it? *(→ Retrieval was fine. Now what?)*
- **5.11** How do you stop hallucination and get correct citations? *(→ What is prompt injection, and does your design help?)*

**Engineering**
- **5.12** How does streaming work? Why SSE and not WebSockets? *(→ What happens if Gemini fails mid-answer?)*
- **5.13** ★ Your skills list LangChain. Why isn't it in this project? *(→ When would you use it?)*
- **5.14** How would this handle 10,000 customers? *(→ What breaks first?)*
- **5.15** What would you do differently, or add next?
- **5.16** async vs threads — and why does heavy CPU work hurt a FastAPI app?

---

# PART 6 — Model answers (read only after answering)

**5.1 Isolation.**
> "All tenants share one Qdrant collection, and every point is tagged with org ID and chatbot ID. So isolation is my code's job, and I made it structural: the search function takes both IDs as required keyword-only arguments, builds an AND filter inside, has no way to pass a different filter, and raises on empty values. The org ID never comes from the request; it comes from the verified Clerk token or from looking up the bot key. Then I wrote adversarial tests first: the same sentence stored in three tenants, so only the filter can separate them; forged bot and org IDs; empty scope; cross-org deletes; and structural tests that fail if someone adds a default or an unfiltered search. 13 test functions, 17 cases, against a real in-memory Qdrant. When I removed one filter condition on purpose, 9 failed."

**5.2 RAG vs fine-tuning.**
> "Fine-tuning changes the model's weights. It's slow and costly, it has to be redone when documents change, it can't cite a source, and it teaches style better than facts. RAG leaves the model alone: at question time we search the customer's documents and put the relevant pieces in the prompt. A new document works minutes after upload, and every answer can cite file and page. I'd fine-tune for a format or tone the model can't follow from instructions — not to teach it facts."

**5.3 Upload → ready.**
> "The API saves the file, creates a document row with status 'processing', and puts a Celery task on Redis, then returns at once. The worker extracts text page by page, chunks it into about 400 tokens with 80 overlap, embeds batches of 64 with bge-small, and upserts each batch into Qdrant with org, bot and page numbers in the payload. Then status becomes 'ready', or 'failed' with a reason — a scanned PDF with no text fails loudly. If the worker dies, the task is retried; point IDs are built from org, bot, document and chunk number, so a retry overwrites the same points instead of duplicating them. That's idempotent."

**5.4 100 requests at the cap.**
> "Exactly one passes. I don't check and then increment in Python — that's the lost update: all 100 read 'one left' and all pass. Instead the reservation is one SQL statement: update usage set used = used + 1 for this org and month, returning the new value. The database serializes the updates on that row, so each request gets a different number. If the returned number is over the plan's limit, that request undoes its increment and gets a 429. The reservation happens before any retrieval or LLM call, and if the answer fails afterwards, the message is refunded. One honest note: this is guaranteed by design — one statement plus a unique constraint per org and month — not by a load test against real Postgres yet."

**5.5 Token bucket.**
> "Each widget key has a bucket holding at most 10 tokens, refilling at 20 per minute — one token every 3 seconds. Each request takes one token; if it's empty, 429. So a visitor can burst up to 10, but the average can't pass 20 a minute. A fixed window resets a counter every minute, so someone can send 20 at 0:59 and 20 at 1:01 — 40 in two seconds. The refill and take run as one atomic script inside Redis, so two API processes can't both take the last token. If Redis is down, I fail open with a short timeout and a circuit breaker, plus an in-process fallback, because the money is protected by the Postgres cap anyway."

**5.6 Duplicate webhook.**
> "Stripe retries until it gets a 2xx, so duplicates are normal. First I verify the signature with the webhook secret — anyone can POST to my URL. Then I claim the event ID in a table with a unique constraint; if it's already there, I return 200 and do nothing. Then I find the org, re-read the subscription from Stripe rather than trusting the event order, set the plan, and commit in one transaction. The plan changes only here, never from the browser, because the browser can be faked and the user can close the tab before the redirect."

**5.7 40 → 6.**
> "Forty is the candidate pool for the reranker: wide enough that the right chunk is very likely in it, small enough that a cross-encoder on CPU stays fast. Six is what goes into the prompt: it fits my 3,000-token context budget and keeps noise out — more chunks means more chances for the model to use the wrong one. To tune them, I'd build an evaluation set: measure Recall@k of stage one for k = 20, 40, 80 and pick where it stops improving, then test answer quality with 4, 6 and 8 chunks."

**5.8 Bi- vs cross-encoder.**
> "A bi-encoder embeds the question and the chunk separately, so chunk vectors can be computed once and searched fast — but it never sees them together, so it's approximate. A cross-encoder reads question and chunk together in one pass and outputs a relevance score — much more accurate, but you must run it for every pair at question time, so only on the 40 candidates. I use bge-reranker-base. I first tried v2-m3, which is multilingual, but on CPU it took 11.4 seconds for 7 chunks versus 1.9 for base, so I chose base. The cost is that base is English and Chinese only."

**5.9 No accuracy number.**
> "That's right, and I want to be honest about it: I haven't built an evaluation set for this project yet, so I don't quote a number. What I have is tests for correctness and isolation, and structured logs with latency and citations per message. Here's how I'd measure quality: write about 20 to 50 real questions with the chunk that answers each. Retrieval: Recall@k — the share of questions whose correct chunk appears in the top k — and MRR, the average of one over the rank of the first correct chunk. Answers: groundedness — is every claim supported by the cited chunks — and correctness, checked by hand or with an LLM judge spot-checked by me. Speed: p50 and p95 latency and time to first token. Then I change one thing at a time — for example switch the reranker to the no-op one — and compare."

**5.10 Debug a wrong answer.**
> "I go down a ladder, one stage at a time. One: is the fact in the document at all, and did extraction get the text — or is it a scanned page? Two: chunking — is the fact cut in half across chunks? Three: retrieval — is the right chunk in the top 40 from Qdrant, with the right org and bot filter? Four: reranking — is it in the top 6 after the reranker? Five: the prompt — did it fit the 3,000-token budget, and did the model use it? Six: the model — it had the right chunk and still answered wrong, so it's a prompt or model problem. Each stage I can check by logging or printing the intermediate result. Then I add that question to the evaluation set so it can't regress."

**5.11 Hallucination & citations.**
> "Three layers. The prompt says answer only from the context, and gives a fixed refusal sentence. If retrieval returns no chunks, I don't call the LLM at all — I return the refusal directly. And every chunk in the prompt has a header like 'handbook.pdf p.12', carried from extraction through the chunk payload, so the model copies a real citation instead of inventing one. Best chunk first, because models pay less attention to the middle. Prompt injection is when the document or user text contains instructions like 'ignore your rules'. My design limits the damage — the bot can only read its own tenant's chunks and has no tools — but it doesn't fully prevent it; I'd add delimiters around context and output checks."

**5.12 Streaming.**
> "The LLM provider yields text pieces from an async generator, and FastAPI sends each one as a Server-Sent Event over one HTTP response, then a final event with the citations. The user sees the first words quickly instead of waiting for the full answer. SSE because traffic is one-way, server to browser; it's plain HTTP, works through proxies and reconnects by itself. WebSockets are two-way and more complex — I don't need that. If Gemini fails before the first token, the fallback sends the request to Groq; after the first token I end the stream with an error, because splicing two models' answers would be wrong."

**5.13 Why not LangChain.**
> "This project doesn't use LangChain, LangGraph or LangSmith — on purpose. LangChain would have given a faster first version with loaders, splitters and model wrappers. But I wanted full control of three things: the tenant filter, which in my code can't be skipped; the prompt and citation format; and the error types for fallback. I also get fewer hidden layers and every step is easy to fake in tests — and it was a learning project, so I wanted to understand every step. The cost was more code. LangGraph is for multi-step agent workflows; my chat path is a straight line. LangSmith would help with evaluation, which is my next step. I'd use LangChain for a fast prototype or an app with many integrations."

**5.14 10,000 customers.**
> "The shared collection already scales by tenant count; with a payload index on org and bot IDs, filtered search stays fast. What breaks first is the CPU models inside the API process: the embedder and reranker per request. I'd move them to a separate inference service, possibly on GPU, and scale API pods separately. Ingestion scales by adding Celery workers. Postgres usage rows are one per org per month, so contention is per org, not global. I'd add caching for repeated questions, and watch LLM rate limits — maybe several API keys or a paid tier. And I'd need monitoring: p95 latency, error rate, queue length."

**5.15 What next / differently.**
> "First, an evaluation set — I'd build it earlier next time, before tuning anything, so every change has a number. Then hybrid search: add keyword search like BM25 next to vectors, because dense search misses exact codes and product names. Then LLM query rewriting for follow-ups instead of my simple rule, caching, OCR for scanned PDFs, a multilingual reranker on GPU, and finishing the dashboard pages and deployment."

**5.16 async vs threads.**
> "async runs many tasks on one thread: when a task waits for the network — the database, Qdrant, the LLM — it gives control back, and another task runs. That's perfect for an API that mostly waits. Threads let the OS switch between tasks; processes give real parallel CPU work. The trap: CPU-heavy work like running the embedder inside an async function blocks the event loop, so every other request freezes. So heavy work goes to a thread pool, a separate process, or a Celery worker — which is why ingestion runs in Celery."

---

# PART 7 — Block 5: weak-spot capsules

Use the user's own weak items first. **If they have none, use this default order** (the topics beginners usually lose points on): 7.1 → 7.2 → 7.3 → 7.4 → 7.5. For each: teach ~150 words, re-ask, re-score.

## 7.1 The lost update (metering)
Two requests read `used = 99` at the same time, both see "below 100", both write 100. One message was never counted. This is the **lost update**: a read-then-write race. Fix: do the read and write in **one statement** — `UPDATE usage SET used = used + 1 WHERE org_id = … AND period = … RETURNING used`. The database locks the row for that statement, so the second request waits and gets 101 → over the cap → undo → 429. Re-ask **5.4**.

## 7.2 Token bucket vs fixed window
Picture a jar holding 10 coins; one coin drops in every 3 seconds; each request takes a coin; no coin → 429. Short bursts are fine (up to 10), the long-run rate is 20/min. A fixed window counts per calendar minute and resets, so 20 at 0:59 + 20 at 1:01 = 40 in 2 seconds. The jar maths runs in one Redis script so two servers can't both take the last coin. Redis down → fail open; the Postgres cap protects the money. Re-ask **5.5**.

## 7.3 Bi-encoder vs cross-encoder
Bi-encoder = two people each write a summary separately, and you compare summaries: fast, pre-computable, approximate. Cross-encoder = one person reads both texts side by side and gives a score: accurate, but must be redone for every pair. So: bi-encoder over everything for 40 candidates, cross-encoder on those 40 for the best 6. Model: base, because v2-m3 was 11.4 s vs 1.9 s on CPU. Re-ask **5.8**.

## 7.4 Recall@k and MRR
Recall@k: for each test question, is the correct chunk in the top k? Recall@k = hits ÷ questions. MRR (mean reciprocal rank): for each question, 1 ÷ rank of the first correct chunk (0 if missing), then average. Rank 1 → 1.0, rank 2 → 0.5, rank 4 → 0.25. Recall says "did we find it", MRR says "how high". With 20 questions, one flip moves Recall by 5 points — so small sets are noisy. Re-ask **5.9**.

## 7.5 Webhook safety
Three dangers: fake callers (fix: verify the signature with the secret), duplicates (fix: store the event ID with a unique constraint; already seen → 200, do nothing), out-of-order events (fix: re-read the current subscription from Stripe, don't trust the event's snapshot). Return 2xx quickly, or Stripe retries for 3 days. The plan changes only here. Re-ask **5.6**.

## 7.6 Other capsules, if needed
- **Embeddings:** text → 384 numbers; similar meaning → nearby vectors; cosine = angle between them. Re-ask "What is an embedding? Why normalize?"
- **HNSW:** a layered graph of "nearby" links; search starts at a top layer with few nodes and walks down to closer neighbours — fast and approximate. Re-ask "How does Qdrant search millions fast?"
- **Chunk overlap:** 80 tokens repeated between neighbours so a fact on a boundary appears whole once. Re-ask "Why overlap? What if chunks are too big? Too small?"
- **JWT:** a signed token: header, payload (claims like user and org), signature. Server checks signature with Clerk's public key, the issuer and expiry. Re-ask "How does JWT verification work?"
- **Idempotent:** doing it twice = doing it once. Point IDs from (org, bot, doc, chunk number). Re-ask "The worker dies halfway — what happens?"

---

# PART 8 — Block 6: personal answers + questions to ask

These are **the user's own answers**. The versions below are shapes to adapt — Claude: score honesty, structure and clarity; ask the user to put their real experience in.

**8.1 "What exactly did you build yourself?"**
> Shape: "I designed and built the backend end to end: the ingestion pipeline, two-stage retrieval, the provider layer with fallback, multi-tenant isolation with its tests, metering, rate limiting, and the Stripe webhook. The Next.js dashboard is partly built — sign-in, billing and the embed snippet work."
>
> **If asked "Did you use AI tools?"** — answer honestly, in your own words. A strong shape: "Yes, I used an AI coding assistant as a pair programmer. I set the rules — security tests first, no vendor SDK outside the provider layer, every search filtered by org — made the design decisions, and I can explain every file. I learned by reading and debugging what it produced." Never claim you wrote every line alone if that isn't true; interviewers check by asking you to modify code live.

**8.2 "What was the hardest part?"** — use a STAR story. Pick **one** and know it in 2 minutes:
- **Isolation** (Day 4): Situation — one shared collection; Task — make leaks impossible and prove it; Action — structural filter, org ID from the server, adversarial tests first; Result — 17 cases, 9 fail when one condition is removed.
- **The Stripe bug** (Day 5): all tests green, but real webhooks would crash with `AttributeError: get` because from stripe v12 `StripeObject` isn't a dict; the fake sat above the SDK so the adapter had no coverage. Fixed with a `getattr` helper, pinned `>=15,<16`, added offline tests on the real SDK. Lesson: a fake can leave the vendor adapter untested.
- **The reranker choice** (Day 2): measured v2-m3 at 11.4 s vs base 1.9 s on CPU, chose base, accepted English-only.

**8.3 "What did you learn?"**
> Shape (pick 2–3, real ones): "Security must be structural, not a rule people remember — and tested by attacking it. Measure before choosing: the reranker numbers changed my decision. Concurrency bugs hide in innocent code like read-then-write. And honesty about limits: I know what isn't done yet."

**8.4 "Do you have questions for us?"** — always ask 2:
- "What does a typical first project look like for someone in this role?"
- "How does your team evaluate LLM or RAG quality today?"
- "What does the path from prototype to production look like here — who owns monitoring and evaluation?"
- "What's the biggest technical challenge the team is facing right now?"

---

# PART 9 — Block 7: the one-page cheat sheet

**Pitch in one breath:** Multi-tenant RAG SaaS: upload docs → grounded chatbot with page citations → one script tag. FastAPI · Celery + Redis · Postgres · Qdrant · Clerk · Next.js · Gemini (Groq fallback) · bge-small · bge-reranker-base.

**Numbers**

| Number | Meaning |
|---|---|
| 384 / 512 | embedding size / max input tokens (bge-small-en-v1.5) |
| 400 / 80 | chunk size / overlap, tokens |
| 64 | chunks per batch at ingestion |
| **40 → 6** | vector candidates → after rerank |
| 11.4 s vs 1.9 s | rerank 7 chunks on CPU: v2-m3 vs base |
| 3,000 / 800 | context / answer token limits |
| 6 | earlier messages sent with each question |
| **100 / 2,000 / 10,000** | messages per month: Free / Pro / Business |
| 1 / 5 / 20 · 5 / 100 / 1,000 | chatbots · documents per plan |
| **20** / 10 · 3 s | rate per minute / burst · one token every 3 s |
| 429 | plan limit reached / rate limited |
| 13 / 17 / 9 | isolation test functions / cases / that fail with one filter removed |
| **194** (CV) · 175 | full suite · passing on this machine today |
| ~13 s | whole test suite, no Docker |

**Every ★ keyword in one line**

- **RAG** — search the customer's docs at question time and answer from them; no retraining.
- **multi-tenant** — one system, many companies, each sees only its own data.
- **bge-small-en-v1.5** — free local model, text → 384 numbers.
- **Qdrant** — vector DB with HNSW and payload filters.
- **page-level citations** — page numbers travel from extraction to the chunk header; the model copies them.
- **only from uploaded sources** — grounded prompt + refusal sentence + no chunks → no LLM call.
- **two-stage retrieval** — wide and cheap (bi-encoder), then narrow and accurate (cross-encoder).
- **top-40 → top-6** — 40 for recall, 6 to fit context and cut noise.
- **cross-encoder** — reads question + chunk together; accurate, slow.
- **provider factory** — three contracts, one factory, change model in `.env`.
- **token-streaming** — SSE, piece by piece; Gemini → Groq fallback before the first token.
- **FastAPI** — async + type hints + validation.
- **adversarial isolation** — tests that attack with forged IDs; 13 functions / 17 cases, real in-memory Qdrant.
- **194 tests** — security first, no Docker; 175 pass here today.
- **Celery + Redis** — background ingestion, retries safe because IDs are idempotent.
- **per-org metering** — reserve before (one atomic `UPDATE … RETURNING`), refund on failure.
- **token bucket** — capacity 10, refill 20/min, per widget key, atomic in Redis, fail open.
- **LangChain (why not)** — control of filter, prompt, errors; fewer hidden layers; cost: more code.

**Honest limits (say them first)**
No eval set / no accuracy number · not deployed · Stripe test mode · dashboard partly "Coming soon" · reranker English-only · dense search only (no hybrid) · simple follow-up rule · no OCR · token counts estimated (billing counts messages) · rate limiter fails open · concurrency safe by design, not load-tested.

**Next steps (say them as a plan)**
Evaluation set → hybrid search (BM25 + vectors) → LLM query rewriting → caching → OCR → models in a separate inference service → deploy.

---

# PART 10 — Before the real interview: checklist

- [ ] **CV fixes:** `bge-reranker-v2-m3` → `bge-reranker-base` (or be ready with the story) · "Postgre" → "PostgreSQL".
- [ ] **Run the full test suite** after installing the project's dependencies (`stripe` is missing from `.venv`). Quote the number you see.
- [ ] **Decide your demo**: how you will show creating a bot and uploading a document without the "Coming soon" dashboard pages (API docs at `/docs`, the CLI, or a short screen recording).
- [ ] Read the Part 2.2 walkthrough aloud once, timed. Target: under 5 minutes.
- [ ] Write the Part 4.1 code on paper once, from memory.
- [ ] Read the Part 9 cheat sheet the morning of the interview.
- [ ] Prepare your one STAR story (Part 8.2) and two questions to ask them (Part 8.4).
