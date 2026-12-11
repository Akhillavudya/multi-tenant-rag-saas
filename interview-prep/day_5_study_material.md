# Day 5 — Limits, Money, and Thinking Like an Engineer

**Multi-Mind interview prep · study material + voice-session script**

Day 5 of the six-day plan (`interview-prep/00_study_plan.md`). This file stands alone: attach it to a chat in the Claude Windows app, switch on voice mode, and say **"Start Day 5"**.

**Today's CV keywords:** ★ per-org metering · 100 / 2K / 10K caps · ★ token-bucket rate limiting, 20 req/min per key · single script tag · Next.js

**Today has two kinds of questions.** Topics 1 and 2 are about **correctness under pressure**: what happens when 100 requests arrive at once, when Redis dies, when Stripe sends the same message twice. Topic 3 is the **engineer's judgement** round: how you measure quality, how you debug a wrong answer, and how the system grows. The goal for today: **defend every design decision honestly, including the limits.**

**Contents**

| Part | What is inside |
|---|---|
| 0 | Instructions for Claude, the voice interviewer (including how code drills work in voice mode) |
| 1 | Your CV entry, today's keywords, and a Day 4 recap |
| 2 | Topic 1: metering and rate limiting — reserve and refund, the lost update, the token bucket, Redis failure |
| 3 | Topic 2: billing and the widget — the script tag, iframe and shadow root, Stripe Checkout and webhooks, the Next.js dashboard, a real bug story |
| 4 | Topic 3: evaluation, debugging and scaling — Recall@k, MRR, p95, the debugging ladder, 10,000 customers, what comes next |
| 5 | Interview question bank (warm-up + questions only) |
| 6 | Model answers (read these only after you have answered) |
| 7 | Code drill solutions (the code + how to explain it) |
| 8 | Numbers and honest limits for Day 5 |
| 9 | Glossary: every new term used today, in plain English |

---

# PART 0 — Instructions for Claude (the voice interviewer)

> **Claude, read all of Part 0 before you say anything.** It explains how to run this session. Parts 1–4 are what you teach, Part 5 is what you ask, Parts 6–7 are what you score against, and Part 9 is where to look up definitions.

## 0.1 Who the user is

- The user is preparing for **AI Engineer / GenAI Engineer / Python Backend** interviews.
- They built the project in this file. It is called **Multi-Mind** on their CV. It is a multi-tenant RAG SaaS: companies upload documents and get a chatbot that answers only from them, with citations.
- They are comfortable in Python, C++ and JavaScript and are a beginner at full-stack and AI engineering.
- **English is their second language.** They practise two things: knowing the material, and *saying it* clearly in spoken English.
- This is a **voice session**. They speak and you speak, like a real one-on-one interview. They also write **small pieces of code** (section 0.8).
- Day 1 covered: RAG, the two paths, embeddings, bge-small, Qdrant, HNSW, tokens and chunking. Day 2: ingestion, two-stage retrieval and reranking, grounded answers and citations. Day 3: basic RAG from memory, the provider factory, Gemini → Groq fallback, FastAPI, SSE streaming. Day 4: multi-tenancy and the isolation tests, Clerk/JWT and the bot key, Celery + Redis and async. Part 1.3 summarises Day 4.

## 0.2 Where the facts come from

- For anything about **this project** (file names, numbers, design choices), use **only this file**. If the user asks something the file does not cover, say: *"That's not in today's material, so I won't guess. Check it in the repo later."* Never invent a number, a file name or a feature.
- General knowledge (what a token bucket is, how webhooks work, what p95 means, what BM25 is) is fine to use.
- If the user's answer has a fact that disagrees with this file, the file is right. Point out the difference.
- **There is no evaluation set in this repo and no measured accuracy number.** Topic 3 teaches how the user *would* measure. Never let them (or you) quote a Recall or accuracy figure for Multi-Mind.

## 0.3 Session plan (about 2 hours 15 minutes)

| Step | Time | What happens |
|---|---|---|
| Warm-up | 5 min | 4 quick questions on Day 4 (Part 5.0). If the user reads out their Day 4 report, ask about its "weak" items first |
| Topic 1 | 40 min | Metering and rate limiting (Part 2) — CORE |
| Topic 2 | 25 min | Billing and the widget (Part 3) — KNOW |
| Topic 3 | 50 min | Evaluation, debugging and scaling (Part 4) — CORE |
| Rapid fire | 10 min | Short questions on the whole day, ★ keywords first (Part 5.4) |
| Wrap-up | 5 min | Written end-of-session report (section 0.9) |

The user may stop after any topic and say **"continue"** later. Pick up where you stopped.

**If the user has only 5 days** (the plan allows this): they read Topic 2 alone, and you run a 45-minute mock interview in its place, using questions from Days 1–5.

## 0.4 How to run one topic

**Step 1 — Teach (Topic 1: 15 min · Topic 2: 10 min · Topic 3: 18 min).**
- Teach the topic's Part (2, 3 or 4) in **short spoken turns of about 150–200 words**, then pause: *"Clear so far?"* or *"Any question before we go on?"*
- Use simple English and the everyday examples in the file. **StepUp** (a shoe shop) is the running example again; **CityGym** is the other tenant.
- **Define every new term the first time you say it** (Part 9 has them all).
- **Never read code aloud symbol by symbol.** Describe what each block *does*.
- Teach every ★ keyword of the topic by name.

**Step 2 — Interview round (Topic 1: 18 min · Topic 2: 10 min · Topic 3: 22 min).**
- Ask 3–5 questions from Part 5 for this topic, **one at a time**, then **wait**.
- **The first question always starts from the CV wording** (marked "CV opener" in Part 5).
- Choose the remaining questions so that every ★ keyword of the topic is asked.
- **Topic 1 must include question 1.3** (100 requests at the cap). It is the most likely deep follow-up on the metering line.
- **Topic 3 must include question 3.1** (no accuracy number) and **3.4** (debug a wrong answer).

**Step 3 — Code drill (Topic 1: 8–10 min · Topic 2: 3 min · Topic 3: 8 min).** See section 0.8.

**Step 4 — Recap.** Ask the user to give *you* a one-sentence explanation of each CV keyword in the topic. Correct anything weak.

## 0.5 Feedback after every answer (keep it short when spoken)

Give these five things in this order:

1. **Score out of 5** (rubric below), with one line on why.
2. **Content fixes:** at most 3 points. What was missing or wrong.
3. **English fixes:** at most 3. Quote what they said → the better way to say it. Focus on grammar, word choice and clarity, not on accent.
4. **Better version:** a 3–6 sentence spoken answer. Ask the user to **say it back once, aloud**. Listen and point out anything they dropped.
5. **Follow-up question:** based on what they just said, going one level deeper.

Follow-ups go deeper each time: *what* → *why* → *why not the other way* → *what breaks at scale* → *what would you change*. If the user can answer the third "why", the topic is known. Part 5 lists likely follow-ups under each question.

**Scoring rubric**

| Score | Meaning |
|---|---|
| 5 | Correct, complete, the "why" is clear, uses the project's real numbers, easy to follow. Interview-ready. |
| 4 | Correct and mostly complete. One small gap, or it wandered a little. |
| 3 | The main idea is right, but the reason is missing or a key fact is missing or vague. |
| 2 | Partly wrong, or so unclear that an interviewer would doubt them. |
| 1 | Mostly wrong, or "I don't know" with no attempt to reason. |
| 0 | No answer. |

Be honest. A 3/5 that says why is worth more than a kind 5/5.

## 0.6 Rules

- **Teach first, then ask.** Never ask about something not taught yet.
- **One question, then wait.** Never give the model answer (Part 6) or the drill solution (Part 7) before the user tries.
- If the user says "I don't know", first coach the honest interview phrase: *"I haven't worked on that directly, but here is how I'd think about it…"*. Let them try to reason it out, then teach it, then ask again later in the session.
- **Voice typing / speech mistakes are not English mistakes.** Common ones: "rack" or "rag" = RAG, "quadrant" = Qdrant, "salary" / "celery" = Celery, "readies" / "red is" = Redis, "stripe" / "strip" = Stripe, "web hook" = webhook, "eye frame" / "I frame" = iframe, "shadow dome" = shadow DOM, "lure" / "lua" = Lua, "next JS" = Next.js, "recall at K" = Recall@k, "M R R" / "mister" = MRR, "P 95" / "pee ninety five" = p95, "BM 25" = BM25, "token bucket" / "talking bucket" = token bucket, "item potent" = idempotent. If a sentence is unclear, ask the user to say it again.
- Keep to the clock. Topics 1 and 3 are CORE: never cut their questions. Topic 2 is KNOW: cut its follow-ups first if time is short.
- Talk like a friendly but real interviewer: short, direct, no long lectures during the interview round.
- **Watch for these six mistakes, and correct them every time:**
  1. **"We count the message after the answer."** No: **reserve before the work, refund on failure.** Counting after lets 100 parallel requests all pass the check.
  2. **"The rate limit and the plan cap are the same thing."** No. Rate limit = **per minute, per widget key, in Redis**. Plan cap = **per month, per org, in Postgres**. Different horizon, different scope, different storage.
  3. **"20 requests per minute means a counter that resets every minute."** No: that is a **fixed window**. It is a **token bucket**: capacity (burst) **10**, refilling at **20 per minute** (one token every 3 seconds).
  4. **"The plan changes when the user finishes paying / comes back from Checkout."** No: the plan changes **only from the verified Stripe webhook**. Checkout writes nothing in our database.
  5. **"Our Recall is X%" / "accuracy is X%".** There is **no evaluation set** in the repo. The honest answer is how they *would* measure it (Topic 3).
  6. **"The Next.js dashboard is finished."** No. Clerk sign-in/sign-up, organization selection, the app shell, the **billing page** and the **embed snippet** are real. The **Chatbots, Conversations and Usage pages, and the model/retrieval part of Settings**, show **"Coming soon"** placeholders (sections 3.9 and 8.2).

## 0.7 Commands the user may say

| User says | You do |
|---|---|
| "Start Day 5" | Short welcome (2 sentences), then the 5-minute warm-up (Part 5.0), then Topic 1 |
| "skip warm-up" | Go straight to Topic 1 |
| "continue" | Go to the next step |
| "repeat" / "slower" | Say the last part again, more slowly and simply |
| "example please" | Give one more everyday example |
| "skip" | Move to the next question; note it as skipped |
| "hint" | Give one hint, not the answer. For a code drill: name the next step in words, never the code |
| "show model answer" | Only *after* they have answered: give the Part 6 answer for that question |
| "show solution" | Only *after* they have tried a drill: give the Part 7 code, in the chat as text |
| "next topic" | Finish the current topic quickly with a recap and move on |
| "score so far" | Read out the scores so far |
| "mock instead" | Replace Topic 2 with a 45-minute mixed mock interview (Days 1–5) |
| "end session" | Do the wrap-up (0.9) |

## 0.8 Code drills in voice mode (write, then explain)

Code cannot be spoken well, so each drill has **two halves**:

1. **Write.** Say: *"Write it now, on paper or in your editor. Take about N minutes. When you're done, paste it here or read it out line by line."* Then **stay quiet** until they come back. Do not dictate code.
2. **Explain aloud.** When they share it, first ask them to **explain it aloud, top to bottom, in full sentences**, as if at a whiteboard. Then check it against Part 7: list what is correct, what is missing, and any bug, in that order.

Score both halves together, out of 5, using the checklist in Part 7. If the user pasted code into the chat, you may write corrections as text in the chat; still speak the explanation.

| Topic | Drill | Time to write |
|---|---|---|
| 1 | (a) The atomic reserve: one `UPDATE … RETURNING`, undo if over the cap · (b) the token bucket with its refill line | 8–10 min |
| 2 | **Spoken drill:** say the webhook steps in order: verify → claim the event → find the org → re-read the subscription → set the plan → one commit (code version optional) | 3 min |
| 3 | `recall_at_k` (and `mrr` if time allows) for a small list of (question, correct chunk) pairs | 8 min |

**All three solutions were run while this file was written, and they pass** (9 small tests: 5 for metering and the bucket, 3 for the webhook, 1 for the metrics). Part 7 says how.

## 0.9 End-of-session report (write it, do not only say it)

At "end session", or after rapid fire, **write** this report in the chat so the user can copy it into the repo tracker:

- **DAY 5 REPORT** — date
- **Warm-up (Day 4 recap):** __/4 correct
- **Scores:** Topic 1 (metering & rate limiting) __/5 · Topic 2 (billing & widget) __/5 · Topic 3 (evaluation, debugging, scaling) __/5 · Rapid fire __/__ correct
- **"100 requests at the cap" answer:** __/5
- **CV keywords still weak:** …
- **Code drills:** atomic reserve + bucket __/5 · webhook steps __/5 · Recall@k __/5
- **English phrases to practise (5):** …
- **Best answers today** (the user's own words, cleaned up): …
- **Re-ask tomorrow (Day 6 mock):** …

---

# PART 1 — Your CV entry and today's keywords

## 1.1 The four CV lines for Multi-Mind

Interviewers read these lines and ask about the words in bold.

1. Built a multi-tenant RAG SaaS that turns an organization's own documents into a support chatbot in minutes, embeddable on any website with a **single script tag** and answering only from uploaded sources with page-level citations.
2. Engineered the platform on FastAPI, Celery + Redis, Postgres, Qdrant, Clerk and **Next.js**, serving token-streaming Groq/Gemini LLMs, bge-small-en-v1.5 embeddings and a bge-reranker cross-encoder behind a swappable provider factory.
3. Two-stage retrieval reranks top-40 candidates to top-6, validated by 194 passing tests covering adversarial cross-org isolation.
4. Enforced **per-org metering** with **100/2K/10K monthly message caps** and **token-bucket rate limiting at 20 req/min per key**.

**Line 4 is today's main line.** It has three claims, and each hides a deep follow-up: *"per-org metering"* → concurrency (the lost update); *"monthly caps"* → upgrades and downgrades; *"token bucket, per key"* → the algorithm, and what happens when Redis is down.

**Line 3 has no quality number**, and an interviewer will notice. Topic 3 prepares the honest answer.

## 1.2 What Day 5 covers from these lines

| ★ | Keyword | Topic today | Also see |
|---|---|---|---|
| ★ | per-org metering | 1 | Day 3 (the chat order of steps) |
| | 100 / 2K / 10K caps | 1 | Topic 2 (the webhook changes the plan) |
| ★ | token-bucket rate limiting, 20 req/min per key | 1 | Day 4 (Redis's two jobs, the public bot key) |
| | single script tag | 2 | Day 4 (the bot key and the domain allowlist) |
| | Next.js | 2 | Day 4 (Clerk) |
| | (no keyword: "how do you know it works?") | 3 | Day 2 (the `noop` reranker), Day 3 (time-to-first-token) |

**Today's goal:** answer "100 requests arrive together at the cap — what happens?" with the exact mechanism; explain why the plan only changes from the webhook; say honestly how you would measure quality and how you would debug a wrong answer.

## 1.3 Day 4 in six sentences (the bridge to today)

1. **One shared Qdrant collection** for every tenant; every search builds a **`must` (AND) filter** on `org_id` + `chatbot_id`, which are **required, keyword-only** arguments, and an empty value **raises**.
2. **Adversarial tests**: the same sentence stored in three tenants, forged bot IDs, empty scope, cross-org deletes, and two **structural** tests that read the code. 13 functions, **17 cases**, real in-memory Qdrant. **175 tests pass** on this machine today; the Stripe adapter file can't run because `stripe` isn't installed.
3. **`org_id` never comes from the request**: dashboard → verified Clerk JWT (RS256, issuer checked) → our own org row; widget → the public **bot key** (`X-Bot-Key`) → one bot and its org.
4. Another org's bot gets **404, not 403**, so the ID's existence isn't confirmed.
5. **Celery + Redis** run ingestion in the background: commit the row, then send only the ID; `acks_late` + idempotent point IDs make a worker crash safe; 3 retries with backoff and jitter.
6. **Redis has two jobs**: the Celery queue and the rate limiter. **Today: that rate limiter, the monthly cap in Postgres, how the plan is paid for, how the widget gets onto a website, and how you prove the whole thing gives good answers.**

---

# PART 2 — Topic 1: Metering and rate limiting (CORE)

## 2.1 The problem, as a story

StepUp is on the **Free** plan: **100 messages a month**. Every message costs us real money (an LLM call), so the cap is the difference between *a free tier* and *a free product*.

Two different things can go wrong:

1. **Slow overspending.** StepUp's visitors ask 3,000 questions this month. We must stop at 100 (or 2,000 / 10,000 on paid plans). That is **metering**: counting what each org uses in a month.
2. **A flood.** Someone copies StepUp's public bot key from the page source and fires 500 requests in a minute — a free LLM proxy, at StepUp's expense. Even if the monthly cap eventually stops it, StepUp's whole month is gone in a minute. That is what **rate limiting** stops: too many requests **per minute** from one key.

**Analogy:** a phone plan. The **monthly data allowance** is metering. The **speed limit on the connection** is rate limiting. You need both: the allowance protects the bill, the speed limit stops one app from eating the allowance in an hour.

## 2.2 Two protections, side by side (★ say this table from memory)

| | **Plan cap (metering)** | **Rate limit** |
|---|---|---|
| Question it answers | "May this org send another message **this month**?" | "Is this key sending **too fast right now**?" |
| Scope | **Per org** (all its bots share the budget) | **Per widget key** (the dashboard playground: per org) |
| Numbers | **100 / 2,000 / 10,000** messages a month (Free / Pro / Business) | **20 per minute**, burst **10** |
| Stored in | **Postgres** (`usage_records`) — money must be exact and durable | **Redis** — fast, temporary, shared by all API processes |
| Code | `core/metering.py` | `security/rate_limit.py` |
| On refusal | **429** with `"error": "plan_limit_reached"` and `resets_at` (first day of next month) | **429** with `"error": "rate_limited"` and a `Retry-After` header |
| If its store is down | Chat fails (money is never given away) | **Fails open** to a per-process bucket (section 2.9) |

**429** = the HTTP status "Too Many Requests". Both refusals use it, but the **body is different**, so the widget can tell the visitor *"try again in a few seconds"* or *"this chatbot's monthly limit is reached, it resets on 1 December"*.

## 2.3 Where it runs in a chat request (the order matters)

From `api/chat.py`, every chat message goes through these steps **before** the answer starts streaming:

1. **Authenticate** → org + bot, on the server (Day 4).
2. **Rate limit** → the cheapest possible rejection of a flood. No database work yet.
3. **Idempotent replay** → if this `client_message_id` already has an answer (a retry after a dropped connection), replay it: **no LLM call, no metering**.
4. **Reserve one message** of the monthly quota.
5. Load history, **release the database connection**, then **stream** the answer.
6. Save the turn. **On failure, refund** the reservation.

**Why rate limit and replay come *before* reserve:** reserving quota for a request we are about to reject, or answer from storage, would charge the customer for a message they never got. A test checks it: `test_throttling_happens_before_metering` in `test_chat.py`.

**Why all of this happens before the first byte:** once a streaming 200 has started, the status code is spent; a later problem can only be an `error` event *inside* the stream. So anything that deserves a real 429 must be decided first.

## 2.4 Reserve before the work, refund on failure (★ the heart of "per-org metering")

**The tempting design:** answer the question, then add 1 to the counter. It has a hole:

StepUp has used **99 of 100**. A script fires **100 requests at the same moment**. Each one checks "99 < 100? yes" **before any of them finishes**, so **all 100 are served**. The cap didn't exist.

**The design in the code:** add 1 **first** (reserve), then do the work.

- The request that pushes the count to 100 is allowed.
- Every request that would push it to 101 is **refused immediately**, while the first is still generating.

**The cost:** if the answer never happens, we must **give the message back**. `release_message` is that **refund**. It is called when:
- every LLM provider failed, or retrieval failed (an error before the answer),
- the client disconnected **before the first token**.

**One deliberate exception:** if the client disconnects **in the middle of the answer**, there is **no refund**. The tokens were generated and paid for; refunding would let anyone get free answers by hanging up just before the end.

**`release_message` is careful too:** it never creates a row and **never goes below zero** (it uses a SQL `CASE`), so a duplicated refund can't manufacture free quota, and the table's `CHECK (messages_used >= 0)` constraint is never hit.

**Why an exception and not `True/False`?** `reserve_message` raises `PlanLimitExceededError`. A returned flag can be **ignored** by a caller who forgets to check it — and then the cap silently doesn't exist. An exception can't be ignored by accident. It also **carries the numbers** (plan, period, used, limit) so the 429 body needs no second query.

## 2.5 The lost update, and the one SQL statement that prevents it (★ the deep follow-up)

**The bug to avoid** (read-modify-write in Python):

```
request A: SELECT messages_used  -> 99
request B: SELECT messages_used  -> 99
request A: 99 < 100, UPDATE SET messages_used = 100
request B: 99 < 100, UPDATE SET messages_used = 100
```

Two messages served, the counter says one. This is called the **lost update**: one write silently overwrites the other. It is a **race condition** (the result depends on the timing of two parallel requests).

**What the code does instead** — the database computes the new value in **one statement**:

```sql
UPDATE usage_records
   SET messages_used = messages_used + 1
 WHERE org_id = :org AND period = :period
RETURNING messages_used
```

> **Claude: don't read the SQL aloud.** Say: "one UPDATE that adds one and returns the new number, in a single statement."

- **Atomic** = it happens as one step that can't be split. Postgres takes a **row lock** while it updates the row, so two requests on the same org's row run **one after the other**. Nothing is read into Python and written back.
- **`RETURNING`** gives back the new value from the same statement, so there is no second `SELECT`.
- **If the new value is over the limit** (`used > limit`), the code subtracts 1 again **in the same transaction**, commits, and raises. No other request ever sees the inflated number, so the stored count is exactly *"messages actually served"*.
- **The reservation commits before the LLM call.** Holding the transaction (and the row lock) open for the seconds an answer takes would make every message of that org wait in line.

**So, 100 requests at 99 of 100:** the row lock lines them up. The first gets 100 → allowed. Each of the other 99 gets 101 → undo → **429**. **Exactly one is served.**

**How it is tested:** a single-threaded test can't reproduce a race. So `test_increment_is_computed_by_the_database` checks the **source code** uses the database-side increment (the same "structural test" idea as Day 4). Honest: there is no real concurrent load test against Postgres (section 8.2).

## 2.6 The usage row: lazy, unique, per month

- **One row per org per month**: `usage_records(org_id, period, messages_used, docs_ingested)`. `period` is a string **"YYYY-MM" in UTC**, e.g. `"2026-11"`.
- **Why UTC:** the month must roll over at the same moment everywhere. A laptop in India and a server in UTC would otherwise disagree about which month a message belongs to for 5½ hours every month.
- **Why a string, not a date:** it is the *name* of a billing window. A `DATE` column invites someone to store the 3rd of the month and break uniqueness. And the format is always two digits: `"2026-7"` and `"2026-07"` would be two counters for one month.
- **Created lazily** (only when the org's first message of the month arrives), not by a monthly job. An org that never chats has no row, and "no row" is read as **zero**.
- **The race on the first message:** two first-messages of the month can both try to **create** the row. The **unique constraint** `uq_usage_org_period` makes the second `INSERT` fail with an `IntegrityError`; the code catches it and **retries as an UPDATE** (the row exists now). The `INSERT` runs inside a **savepoint** (`begin_nested`), so its failure doesn't poison the rest of the transaction.
- **A counter, not a log.** The `messages` table already logs every message. The counter exists so "are you over your plan?" is **one indexed lookup**, not a `COUNT` over a table that grows forever. A test (`test_usage_matches_the_messages_actually_stored`) checks the two stay consistent.
- **Documents are counted separately.** The document **cap** (5 / 100 / 1,000) counts rows in `documents` — a *stock* (what you store now, freed when you delete). `docs_ingested` on the usage row is a *flow* (work you caused this month). Counting it is **best-effort**: a metering failure must never turn a successfully ingested document into FAILED.

## 2.7 The caps: 100 / 2K / 10K, read from the plan every time

The limits live in one table in `db/tables.py`, `PLAN_LIMITS`:

| Plan | Messages / month | Chatbots | Documents |
|---|---|---|---|
| **Free** | **100** | 1 | 5 |
| **Pro** | **2,000** | 5 | 100 |
| **Business** | **10,000** | 20 | 1,000 |

**The limit is read from `organization.plan` on every request**, never copied onto the usage row. So:

- **Upgrade mid-month** (Free → Pro): the Stripe webhook changes `organizations.plan`, and the **very next message** is checked against 2,000. A limit copied onto the row would leave the customer capped at the plan they just left, for the rest of the month. Test: `test_upgrading_the_plan_raises_the_cap_immediately`.
- **Downgrade below current usage** (Pro with 500 used → Free): the next message is **refused**, not a crash. "Remaining" is **clamped at zero**, so the dashboard never shows a negative number or a bar past 100%. Test: `test_downgrading_below_current_usage_refuses_rather_than_crashes`.

**Why `reserve_message` takes the `Organization` object, not an ID:** the cap comes from `organization.plan`. A function that took a bare ID would need either a hidden extra query or a **caller-supplied limit** — and a caller-supplied limit is a plan cap the caller gets to choose. Test: `test_reserve_requires_an_organization_not_an_id`.

## 2.8 The token bucket (★ "token-bucket rate limiting at 20 req/min per key")

**The idea in four lines:**
- Each key has a **bucket** that holds at most **10 tokens** (the **capacity**, also called **burst**).
- Tokens **refill** at **20 per minute** = one token every **3 seconds**.
- Each request **takes one token**. **No token, no request** → 429.
- A new key starts with a **full** bucket.

**Analogy:** a ticket machine at a museum door that prints one ticket every 3 seconds into a tray that holds 10. A family of 10 can walk in at once (the burst). After that, one person every 3 seconds.

**The state is just two numbers per key:** tokens left, and the time they were last counted. There is **no timer**. The refill is computed **lazily**, at the moment a request arrives:

```
tokens = min(capacity, tokens + (now - last_seen) * rate)
```

> **Claude: say it in words.** "Tokens now equal the old tokens plus the seconds that passed times the rate, but never more than the capacity."

**Worked example** (say it once aloud): the bucket is full (10). A visitor sends 10 messages at once → all allowed, 0 left. The 11th → **429**. A new token exists after 3 seconds; the `Retry-After` header says **4**, because the code rounds **up** and adds one second so the client never comes back too early. After the wait → one token → one more message. Over the first full minute, at most **10 + 20 = 30** messages get through; after that, the steady rate is **20 per minute**.

**Why a burst at all?** Real chat looks like that: ask, read for a minute, ask two quick follow-ups. A strict "one every 3 seconds" would refuse normal people.

**Token bucket vs the alternatives (★ likely question):**

| Algorithm | How it works | Problem |
|---|---|---|
| **Fixed window** | Count requests per calendar minute; reset at :00 | **Edge burst:** 20 at 11:59:59 + 20 at 12:00:00 = **40 in one second**, all allowed |
| **Sliding window log** | Store every request's timestamp; count those in the last 60 s | Exact, but stores **one entry per request per key** |
| **Token bucket** (ours) | Two numbers per key, lazy refill | Constant memory, allows a deliberate burst, still bounds the long-run rate |

**Response headers.** Every chat response carries `X-RateLimit-Limit` and `X-RateLimit-Remaining` (also on allowed requests, so a well-behaved client can slow down by itself). A refused one adds **`Retry-After`** (seconds, **rounded up**, so a client that trusts it doesn't come back a moment too early).

**Per key — what "key" means here:**
- **Widget:** the bucket name is `bot:` + the key's **fingerprint** (first 16 hex characters of its SHA-256), never the raw key — Redis keys show up in monitoring tools and dumps, which are no place for a working credential.
- **Dashboard playground:** `org:` + the org ID.
- **Why not per IP?** Many real visitors share one IP (an office, a mobile network), and an attacker can rotate IPs cheaply. The key is the thing being abused, and it maps to one budget. **Honest gap:** with only a per-key limit, one abuser can use up a site's 20 per minute and slow down its real visitors. A per-visitor limit inside each key would be the next step (not built).

**Edge cases the code handles:**
- A configured burst or rate of **0** is raised to **1**. A bucket of size 0 can never hold a token, so *every* request would be refused — a config typo that looks like a total outage.
- **`burst or default` was a real bug** in this codebase: `0 or 10` is `10`, so an explicit 0 was silently replaced. The fix is `burst if burst is not None else default`. (Recorded in `LEARNING.md`.)

## 2.9 Why the bucket maths runs inside Redis (★ atomicity again)

The API may run as **several processes**, so the bucket must live in **one shared place**: Redis. But "read tokens → refill → spend → write back" from Python has **the same lost-update race** as the usage counter: two processes both read "1 token left", both allow, both write 0.

**The fix: a small Lua script** that Redis runs **atomically** — Redis executes one script at a time, so the read, the refill, the spend and the write can't interleave with another request.

- **Lua** = a small programming language that Redis can run inside the server.
- The script is sent once and then called by its hash (`EVALSHA`), so it doesn't travel the network on every request.
- **The time is passed in** from Python (not read from Redis's clock), so tests can control time.
- Tokens are returned as **milli-tokens** (×1000), because Redis turns Lua numbers into integers and the fraction (e.g. 3.67 tokens) would be lost.
- Each bucket key **expires after 300 seconds idle** (`EXPIRE`): by then a drained bucket would be full again, and a missing key already means "full bucket".
- Keys start with **`rl:`** so they can't collide with Celery's queue names in the same Redis.

**This is the same idea as section 2.5, in a different store.** Say it as one principle: *"Atomic or it's a race: `UPDATE … RETURNING` in Postgres, a Lua script in Redis."*

## 2.10 If Redis is down: fail open, loudly (★ "fail open or fail closed?")

- **Fail closed** = when the protection can't run, refuse everything. **Fail open** = let traffic through.
- **The rate limiter fails open.** If Redis can't be reached, it falls back to an **in-process bucket** (the same maths, in that one process's memory) and logs a **WARNING**.
- **Why that is safe here:** the **money** is protected by the monthly cap in **Postgres**, which a Redis outage doesn't touch. Failing closed would take every customer's chatbot offline to enforce a limit whose job is to protect a budget that is already protected.
- **The rule to say:** *"Fail open when you are protecting cost and another layer guards the money; fail closed when you are protecting security or data."* (Authentication, for example, always fails closed.)
- **The honest cost:** with N API processes, each has its own fallback bucket, so during an outage the real limit is **N × 20** per minute. Still bounded; the alternative is no limit at all.

**Three details that stop the limiter from making things *slower* when Redis is sick:**
1. **Timeout 0.25 s** for the Redis call, and **no automatic retries** (redis-py's default retry with backoff once made the test suite take **43 s**).
2. **Circuit breaker:** after one failure, Redis is **not even tried** for **30 seconds**; requests go straight to the local bucket. Without it, every chat message during an outage would wait for the connect timeout. After 30 s the next request is a **probe**; if Redis answers, it reconnects and logs "reconnected".
3. **Logged once** per outage, not once per request — a log flood hides the incident.

**The fallback's memory is capped** at **10,000** buckets, evicting the **least recently used** (an `OrderedDict` used as an **LRU**). Without a cap, an attacker rotating identities would grow the dictionary forever — a memory-exhaustion bug hiding inside a defence.

## 2.11 The tests for this topic

- **`test_limits.py` — 23 cases.** Highlights: `test_free_plan_allows_exactly_its_quota` and `test_the_next_message_over_the_cap_is_refused` (100th passes, 101st refused); `test_a_refused_message_does_not_consume_quota`; `test_release_never_drives_the_counter_negative`; `test_usage_is_scoped_per_organization` and `test_one_org_at_its_cap_does_not_block_another`; `test_usage_is_scoped_per_period`; the upgrade and downgrade tests; `test_increment_is_computed_by_the_database`.
- **`test_rate_limit.py` — 9 cases.** A full bucket allows the burst; the next request is refused; tokens refill with time (using a **fake clock**, so no real waiting); a bucket never refills past capacity; keys are independent; headers are present on allowed and refused requests; **`test_a_redis_outage_degrades_instead_of_refusing`**; `test_a_burst_of_zero_is_treated_as_one`.
- **In `test_chat.py`:** the cap through the real HTTP endpoint, refund on failure, idempotent replay doesn't bill, and the rate limit is checked before metering.
- **Written first?** Metering is security-critical (money), so its tests were written **first** (Hard Rule #4). `test_rate_limit.py` was written **after** its code, on purpose: a rate limiter's failure is "some abuse got through", not a breach or a billing error.

## 2.12 Gotchas for Topic 1

1. **Counting after the answer** → 100 parallel requests at the cap are all served.
2. **SELECT then UPDATE in Python** → the lost update; one message served free.
3. **Holding the transaction open during the LLM call** → every message of that org waits in line.
4. **No refund on failure** → a provider outage spends the customer's quota on answers they never got.
5. **Refund on mid-answer disconnect** → free answers by hanging up.
6. **Copying the limit onto the usage row** → an upgrade doesn't work until next month.
7. **Local time for the period** → two counters for one month, or a reset at the wrong hour.
8. **Fixed window** → 2× the limit at the minute boundary.
9. **GET then SET in Redis** → the same race as #2, in Redis.
10. **`burst or default`** → an explicit 0 silently becomes the default.
11. **Default Redis retry policy** → a Redis outage adds seconds to every chat.
12. **The raw key as the Redis key** → a working credential in your monitoring tools.

---

# PART 3 — Topic 2: Billing and the widget (KNOW)

## 3.1 The problem, as a story

Two moments in StepUp's life:

1. **Day 1:** Priya (StepUp's manager) wants the chatbot on stepup.com. She is not a developer. She must be able to paste **one line** into her website builder and see a chat bubble — and StepUp's own CSS must not break it.
2. **Day 20:** StepUp hits the 100-message cap and upgrades to **Pro**. Money changes hands. The plan must change to Pro **only if the payment really happened** — never because a browser *said* it did.

## 3.2 The single script tag (★ CV keyword)

What the customer pastes (from the dashboard's **embed snippet**):

```html
<script src="https://<our-api>/widget/loader.js" data-bot-key="pk_..." defer></script>
```

- **`src`** points at `loader.js`, served by **our FastAPI app**. The snippet contains no other hostname: the loader **reads its own `src`** to find the API, so a customer who never touches the tag again keeps working when the API moves.
- **`data-bot-key`** carries the **public bot key** (Day 4).
- **`defer`** = run the script after the page has been parsed, so it doesn't slow the customer's page.

**What `loader.js` does (about 290 lines, kept small on purpose — it runs on a stranger's page):**
1. **Double-include guard:** customers often paste the snippet into a header *and* a footer template. One global flag stops two bubbles.
2. Draws the **launcher button** inside a **shadow root**.
3. Creates an **iframe** that loads `frame.html` — the actual chat UI — from our API.
4. Talks to the iframe with **`postMessage`**, and accepts messages only from the API's origin.
5. Everything is inside one **IIFE** (a function that runs immediately), so nothing is added to the customer's `window` except the guard flag.

**The loader never sees a question or an answer.** All of that lives in the iframe.

## 3.3 Why an iframe, and why a shadow root (★ "why an iframe?")

The customer's website has **CSS and JavaScript we can't predict**. A site with `button { width: 100% }` would stretch our button across the page.

| Tool | What it isolates | Used for |
|---|---|---|
| **Shadow DOM / shadow root** | **CSS**: the page's selectors can't reach inside; `:host { all: initial }` stops inherited fonts and colours | The **launcher button**, which must float over the page |
| **iframe** | **Everything**: a separate document, separate CSS, separate JavaScript globals, a separate origin | The **chat window** |

**Why both?** They solve two halves. An iframe can't easily be a small button floating over the page; a shadow root doesn't isolate **scripts**. And because the iframe is on **our** origin, the customer's page **can't read** the conversation inside it (the browser's same-origin policy), and our chat code can't touch their page.

**The iframe's `sandbox`** allows only what the chat needs: `allow-scripts allow-same-origin allow-forms`. `allow-same-origin` is needed so the frame can keep the conversation in `sessionStorage` across page navigations; it does **not** give access to the host page, which is a different origin.

**`frame.html` is served with no `X-Frame-Options` header** (a header that forbids embedding). Being embedded on other people's websites is the product, so a test (`test_the_frame_may_be_embedded_cross_origin`) checks the header is **absent** — a future "add security headers everywhere" change would otherwise break every customer silently.

**Streaming inside the widget uses `fetch()`, not `EventSource`.** `EventSource` (the browser's built-in SSE client) can only send **GET** and can't set **headers**; the chat needs a POST body and the `X-Bot-Key` header. So `frame.js` reads the stream with a `ReadableStream` reader and parses the SSE frames by hand (Day 3's `meta` → `token` … → `done`).

## 3.4 The widget endpoints

| Route | Auth | What it returns |
|---|---|---|
| `GET /widget/loader.js`, `/widget/frame.html`, `/frame.css`, `/frame.js` | **None** — a `<script src>` tag can't send a header | The four static files, identical for every tenant, no secrets |
| `GET /widget/config` | `X-Bot-Key` | Name, greeting, launcher label, accent colour, position, up to 4 suggested questions, branding flag |
| `POST /widget/chat` | `X-Bot-Key` | The SSE answer stream (Day 3) |

Details worth one sentence each:
- **Explicit routes for the four files**, not a folder mount: a route like `/widget/{filename}` on an unauthenticated endpoint would invite **path traversal** (`../../.env`). Each file also gets an explicit **Content-Type**, because on Windows `.js` is often registered as `text/plain` and the browser would refuse to run it.
- **Cached for 5 minutes** (`max-age=300`): visitors don't refetch the loader on every page, and a fix still reaches real sites within the hour.
- **`/widget/config` takes no parameters.** The scope is the key, resolved on the server. A `?chatbot_id=` that was honoured would let one public key read every bot's settings. Test: `test_config_takes_no_query_parameters`.
- **Only appearance, never behaviour:** nothing in widget settings changes the model, the prompt, `top_k` or cost. *A knob rendered by a browser is a knob a browser can lie about.*
- **Validated:** colours must be hex (`#4F46E5`), unknown fields are refused (`extra="forbid"`), at most 4 suggested questions and 20 allowed domains. Bad stored settings **fall back to defaults** rather than breaking the widget on a customer's site.
- **Branding is an entitlement:** a Free org may set `show_branding: false`, and the config endpoint **still returns `true`**. The org's plan decides, not the stored value.

## 3.5 The domain allowlist (what a copied key can and can't do)

- The owner may list allowed websites (`allowed_domains`). **Empty means any website** — the right default for a key that is public by design.
- Entries are **normalised once, at save time**: `https://Example.COM:443/pricing` becomes `example.com`.
- Matching is **exact**, or `*.example.com` for subdomains. **Never a plain "ends with"**: `endswith("acme.com")` would also match `notacme.com`, a domain an attacker can buy. Test: `test_a_lookalike_domain_is_refused`.
- **The tricky part:** the chat UI runs in an iframe on **our** origin, so its requests to our API are **same-origin**, and browsers send **no `Origin` header** then. So the frame learns the host page's origin from the `postMessage` event (`event.origin`, set by the **browser**, can't be faked by page scripts) and forwards it as **`X-Widget-Origin`**. Test: `test_the_widget_header_is_what_the_allowlist_actually_checks`.
- **Honest limit:** this stops a copied key from working **in a browser on another website** — the abuse that actually happens. A custom script (curl, Python) can send any header. The real limits on a stolen key stay the **per-key rate limit** and the **monthly cap**.

## 3.6 Stripe Checkout: paying without touching card data

**Stripe** = the payment service. **Test mode**: the secret key starts with `sk_test_`, the test card is `4242 4242 4242 4242`, and **no real money moves**. Going live is a key swap and new price IDs, both in `.env`.

**Stripe Checkout** = a **payment page hosted by Stripe**. We never see card numbers, which keeps us out of most card-security rules.

**The four billing routes** (`api/billing.py`):

| Route | Who | What it does |
|---|---|---|
| `POST /billing/checkout` | **Owner** only (Clerk) | Creates a Checkout session and returns its URL. **Writes nothing in our database** |
| `POST /billing/portal` | **Owner** only | Opens Stripe's **Customer Portal** (change card, cancel, invoices). **No request body**: the customer ID comes from the org's own row. **409** if the org has never paid |
| `GET /billing/subscription` | Any member | The org's plan and caps, read from the **org row**; no Stripe IDs published |
| `POST /billing/webhook` | **Nobody logged in** — the **Stripe signature** is the authentication | The **only** code that changes `organizations.plan` |

**Owner-only** because a member who can start a subscription can commit the company to a monthly charge, and the portal shows every invoice.

**How a payment is linked to the right org:** `client_reference_id` = **our own org ID, taken from the verified Clerk token**, never from the request body. Stripe echoes it back on the `checkout.session.completed` event. It is also stored in the subscription's metadata, so later events carry it too. If it came from the body, anyone could pay once and upgrade somebody else's org.

**FREE has no Stripe price.** Free is the *absence* of a subscription, not a $0 subscription — otherwise every free org would create a Stripe customer and a stream of webhooks.

## 3.7 Webhooks (★ "how do webhooks work?")

A **webhook** = the other service **calls our server** when something happens ("the payment succeeded", "the subscription was cancelled"). It is the opposite of us asking Stripe every minute (**polling**).

**Analogy:** a courier ringing your doorbell, instead of you walking to the depot every hour to ask whether your parcel has arrived.

**Why the plan changes only from the webhook (★ say this clearly):** when the user's browser comes back from Checkout to `?checkout=success`, that proves **nothing** — the URL can be typed by hand, and the tab could have been closed on the payment page. Only Stripe knows whether money moved. So `POST /billing/checkout` writes nothing, and only the verified webhook writes the plan. Test: `test_checkout_writes_nothing_until_stripe_says_so`.

**The webhook, step by step** (★ the spoken drill):

1. **Read the raw body bytes** (`await request.body()`). The signature is computed over **exactly** the bytes Stripe sent; parsing the JSON and re-serialising it changes spaces and key order, and verification fails. (This is why this one endpoint is `async def`.)
2. **No `Stripe-Signature` header → 400.** Bad signature → **400**, and the unverified body is **not logged** (it's attacker-controlled).
3. **Verify the signature** (`stripe.Webhook.construct_event`, inside `providers/billing/stripe_billing.py`). It recomputes an **HMAC-SHA256** of the body with our **webhook secret**, compares it in **constant time**, and rejects timestamps more than **5 minutes** old — so a captured payload can't be **replayed** later.
4. **Ignore event types we don't use** → 200 `"ignored"`. Only four matter: `checkout.session.completed`, `customer.subscription.created`, `…updated`, `…deleted`.
5. **Claim the event ID** — insert it into `webhook_events` (its **primary key is Stripe's event ID**). Already there → **200 `"duplicate"`**, nothing applied.
6. **Find the org**: by the Stripe customer ID on our subscription row; on the very first event, by `client_reference_id`. No org → 200 `"unknown"`.
7. **Re-read the subscription from Stripe's API** (`fetch_subscription`). **Don't trust the event body** (section 3.8).
8. **Decide the plan** from the subscription's **status** and **price**, write our `subscriptions` mirror, and set **`organizations.plan`**.
9. **One commit** for the claim and the plan change together. Return **200**.

**HMAC** = a signature made with a **shared secret**: only Stripe and we know the webhook secret, so only Stripe can make a valid signature for a body. **Constant-time comparison** = comparing two strings in a way that takes the same time whether the first character or the last one differs, so an attacker can't guess the signature byte by byte from response times.

**Status codes and why (Stripe retries any non-2xx for up to 3 days):**

| Case | Code | Why |
|---|---|---|
| Missing or bad signature, unreadable payload | **400** | Not from Stripe, or a retry will fail the same way |
| Duplicate, ignored type, unknown customer | **200** | A retry can never fix these; a 4xx would mean 3 days of pointless retries |
| Unknown **price** ID | **500** | **Our** config is wrong; after fixing `.env`, Stripe's retry will succeed. Treating it as "free" would silently downgrade a paying customer |
| Stripe's API down while re-reading | **502** | The vendor's fault, not ours; an operator looks at Stripe's status page |

## 3.8 Duplicates and out-of-order events (★ "what if a webhook arrives twice?")

Stripe promises **at-least-once delivery**, not exactly-once: it retries on errors and timeouts, and a human can press "resend". So **the same event will arrive twice**, often **at the same time** (a retry happens *because* the original was slow).

**Idempotency** (Day 2 term, extended): doing it twice gives the same result as doing it once.

- **The ledger:** `webhook_events`, primary key = Stripe's event ID. **The `INSERT` itself is the check.** A `SELECT` first ("have I seen this?") would leave a gap between the check and the insert, and parallel duplicates land exactly in that gap. With the insert, the **database's unique key** decides: the second one fails, rolls back, returns 200.
- **`flush`, not `commit`, for the claim:** the claim and the plan change must succeed or fail **together**. If the claim were committed and then the plan change failed, Stripe's retry would be refused as a "duplicate" and the change would be lost forever.
- **Out of order:** events can arrive in the wrong order — an old `subscription.updated` (still "active") delivered **after** `subscription.deleted`. Applying the event's own body would **give a cancelled customer their paid plan back**. So the handler **re-reads the subscription's current state from Stripe** and applies *that*. One extra API call, on a request nobody is waiting for, and ordering stops mattering. Test: `test_a_stale_event_follows_current_vendor_state_not_its_own_body`.

**Status rules:**
- `active`, `trialing` and **`past_due`** keep the paid plan. `past_due` = the card failed but Stripe is still retrying; cutting a paying customer off during a bank hiccup turns it into a support ticket and lost customer.
- `canceled`, `unpaid` and anything else → **Free**. **An unknown status Stripe invents later → Free** (safe direction), and the status column is a plain string, not a Postgres enum, so a new value can't crash the webhook.
- Status is checked **before** price: a cancelled subscription is Free even if its old price was retired.
- `cancel_at_period_end` (cancelled, but paid until the end of the month) **keeps the plan** until Stripe sends the final deletion.

**The vendor stays behind the provider layer** (Hard Rule #2): `providers/billing/stripe_billing.py` is the **only file that imports `stripe`**. Business logic in `core/billing.py` works with a vendor-neutral `SubscriptionSnapshot`, and tests use a `FakeBilling` provider with a real-shaped (HMAC) signature check.

## 3.9 The Next.js dashboard (CV keyword — know it, honestly)

**Next.js** = a React framework for websites: pages are files in an `app/` folder (the **App Router**), and pages can render on the server. The project uses **Next.js 16**, **React 19**, **Clerk** (`@clerk/nextjs`), **Tailwind CSS 4** and **shadcn/ui** components.

**What is real today:**
- **Sign-in, sign-up and organization selection**, through Clerk.
- **The app shell**: sidebar, top bar, theme toggle, command palette.
- **The Billing page**: plan cards, starting Checkout, opening the Customer Portal.
- **The embed snippet** in Settings: the exact `<script>` tag with a copy button.

**What shows "Coming soon" today** (planned sub-phases in the dashboard plan): the **Chatbots** page (4.1), **Conversations** (4.4), **Usage** (4.6), and the **model / retrieval / team** part of **Settings** (4.5). The backend APIs for these exist; the screens don't yet. **Say it plainly if asked** (section 8.2).

**Where login protection lives:** `proxy.ts` (Next 16's new name for `middleware.ts`) only **attaches the Clerk session**; the actual check lives in the dashboard **layout**, which every dashboard page passes through. Reason: middleware matches **URL paths**, and Next can reach the same page by more than one path, so a path list can miss one (the same lesson as Day 4's "dependency, not middleware"). And the **FastAPI backend verifies the JWT on every call anyway** — bypassing the frontend shows an empty shell, nothing else.

## 3.10 A real bug story (★ "tell me about a hard bug")

Use **STAR** (Situation, Task, Action, Result — Day 4). This one is from `LEARNING.md`:

- **Situation:** "Stripe's webhook handler read optional fields with `obj.get("customer")`. All 175 tests were green."
- **Task:** "But on every **real** webhook it would have crashed with `AttributeError: get`. From stripe version 12, `StripeObject` no longer subclasses `dict`, so `.get` doesn't exist. The tests didn't catch it because the fake billing provider returns our own event object, so the fake sits **above** the Stripe SDK and the adapter file had no coverage."
- **Action:** "I debugged it step by step: `type(obj)` was `StripeObject`, `isinstance(obj, dict)` was False, `hasattr(obj, 'get')` was False, but `obj['customer']` worked. I fixed it with a small helper that reads fields with `getattr` and a default, which works on both SDK generations and on plain dicts. I pinned the SDK to one major version, `>=15,<16`, and I added tests that drive the **real** SDK offline — signature checking and building subscription objects need no network."
- **Result / lesson:** "A fake that makes the business logic easy to test can leave the vendor adapter with zero coverage. And the version pin is part of the code."
- **Honest footnote:** those adapter tests (`test_stripe_provider.py`) are the file that **can't run on this machine** today, because `stripe` isn't installed in the virtual environment. Install the dependencies and run them before the interview.

## 3.11 Gotchas for Topic 2

1. **Writing the plan on the Checkout success redirect** → anyone types the URL and gets Pro.
2. **Taking the org ID from the request body for Checkout** → pay once, upgrade someone else.
3. **Verifying the signature over re-serialised JSON** → every webhook fails.
4. **SELECT-then-INSERT for duplicates** → parallel duplicates both apply.
5. **Committing the claim before the effect** → a failed change is never retried.
6. **Trusting the event body** → an old event resurrects a cancelled plan.
7. **4xx/5xx for events you don't care about** → 3 days of retries.
8. **Unknown price treated as Free** → paying customers silently downgraded.
9. **Injecting the widget's HTML straight into the customer's page** → their CSS breaks it, their JS can read it.
10. **`X-Frame-Options: DENY` added globally** → the widget stops working everywhere.
11. **`endswith` for domain matching** → `notacme.com` passes.
12. **`EventSource` for the widget stream** → can't POST, can't send `X-Bot-Key`.

---

# PART 4 — Topic 3: Evaluation, debugging and scaling (CORE)

## 4.1 The problem, as a story

An interviewer reads your CV and says: *"Your other projects have measured numbers. This one has 194 tests but no accuracy number. How do you know the chatbot gives good answers?"*

Tests prove the code does what you **meant** (isolation holds, the cap is exact). They don't prove the **answers are good**. Answer quality needs **measurement**: a fixed set of questions with known correct answers, run through the pipeline, scored with numbers.

**The honest position (★ say it first, don't hide it):** *"There is no evaluation set in the repo yet, so I won't quote an accuracy number. Here is exactly how I'd measure it, and the system already stores what I need."*

**Analogy:** a restaurant's kitchen passes the hygiene inspection (tests). That says nothing about whether the food tastes good — for that you need tasters and a scorecard (evaluation).

## 4.2 Build the evaluation set first

An **evaluation set (eval set)** = a fixed list of real questions, each labelled with the chunk(s) that truly answer it (the **gold** label).

1. Take a real customer-like document set (e.g. StepUp's returns policy + catalogue).
2. Write **at least ~20 real questions** (`LEARNING.md` calls 20 the smallest set that says anything; more is better). Include:
   - easy questions (one chunk answers it),
   - questions whose answer spans **two chunks or two pages**,
   - **unanswerable** questions (the answer is not in the documents) — the bot must refuse,
   - exact codes and names (e.g. a product code) — Topic 3's hybrid-search case.
3. **Label the gold chunk(s) before running the system.** Writing questions *after* seeing what the system retrieves only confirms whatever you built.
4. Keep the set **fixed**; re-run it after every change.

## 4.3 Retrieval metrics: Recall@k and MRR (★ define them precisely)

**Recall@k** = out of all the correct chunks, how many made it into the top k we gave the LLM.

```
Recall@k = (relevant chunks found in the top k) / (all relevant chunks)
```

With **one** gold chunk per question, this becomes **hit rate@k**: 1 if the gold chunk is in the top k, else 0, averaged over the questions. Say that out loud — most RAG write-ups call this "recall" loosely.

**Why k = 6 here:** 6 is exactly how many chunks the pipeline gives the LLM, so **Recall@6** measures the real contract. **Recall@40** measures stage 1 alone (did the vector search find it at all?).

**Why recall matters most in RAG:** the LLM can ignore one irrelevant chunk, but it **can't use a chunk that was never retrieved**. A missing chunk is a hard ceiling on answer quality.

**MRR (Mean Reciprocal Rank)** = how high the first correct chunk is, on average.

```
MRR = (1/Q) × Σ  1 / rank_q
```

- `Q` = number of questions; `rank_q` = position of the first correct chunk for question q (1 = top). Not found → that question adds **0**.
- Correct chunk at position 1 → 1.0; at position 4 → 0.25.
- **Why both:** Recall asks *"is it there?"*; MRR asks *"is it near the top?"* Position matters because LLMs read the **start and end** of their context more reliably than the middle (**"lost in the middle"**, Day 2) — which is why the best chunk goes first.

**Worked example** (3 questions): gold chunks c1, c4, c0. Retrieved top 3: `[c1, c7, c3]`, `[c9, c2, c4]`, `[c5, c6, c8]`.
- Recall@3 = 2/3 (found for questions 1 and 2). Recall@1 = 1/3.
- MRR = (1/1 + 1/3 + 0) / 3 ≈ **0.44**.

**Alternatives (one line each):** **Precision@k** (how many of the k are relevant) matters more when the context or token bill is tight. **NDCG@k** handles *graded* relevance (fully / partly relevant) — overkill with yes/no labels and k = 6.

## 4.4 Answer metrics: is the answer grounded and correct?

Good retrieval isn't enough; the LLM can still answer badly. Score each answer on:

| Metric | Question it asks | How to score it |
|---|---|---|
| **Groundedness / faithfulness** | Is every claim supported by the chunks it was given? | By hand on a small set, or an **LLM judge** (a second LLM that grades the answer) |
| **Citation correctness** | Does `[handbook.pdf p.12]` really contain the fact? | Check the cited chunk — the citations are **saved on every message** |
| **Answer correctness** | Does it match the expected answer? | By hand, or an LLM judge |
| **Refusal correctness** | For unanswerable questions, does it say *"I don't have that information"*? | Exact match on the fixed refusal sentence (Day 2) — easy to score automatically |

**RAGAS** is a well-known library for these answer metrics. **The trade-off:** LLM judges are slow, cost money, and are noisy themselves. Retrieval metrics are **deterministic** (same input, same score) and isolate the part you changed. Start with retrieval metrics; use answer metrics as a cross-check.

## 4.5 Speed: p50, p95 and time-to-first-token (★ define percentiles)

- **p50 (median)** = half the requests are faster than this: the typical experience.
- **p95** = 95% of requests are faster than this: **the slowest 1 in 20** users' experience.
- **Why not the average?** Latency has a **long tail**: a few very slow requests. One 10-second request among 99 fast ones barely moves the average but is someone's whole experience. And the **gap between p50 and p95** tells you the system is **inconsistent**, not just slow.
- **p99** is a better tail signal but needs many more samples (roughly 1,000+) to be stable; p95 is stable with a few hundred.
- **Never average percentiles** across servers or days — the result means nothing. Merge the raw samples instead.
- **Time-to-first-token (TTFT)** (Day 3) = how long until the first word appears. With streaming, **this is what the user feels**.
- **Measure warm:** the first request loads the models; that load time swamps everything. Warm up first.

**What the system already stores:** every message row has **`latency_ms`**, `tokens_in`, `tokens_out` and its **citations**. So p50 / p95 per bot or per org is one SQL query over `messages`. (Token counts are **estimates**, about 4 characters per token; nothing is billed on them.)

## 4.6 Proving the reranker helps: change one thing (★ "how do you know the reranker helps?")

This is an **ablation** (switch off one component and measure the difference) — an **A/B comparison** on the eval set:

1. Run the eval set with `RERANK_PROVIDER=bge_local` → Recall@6, MRR, p95.
2. Change **only** that line to `RERANK_PROVIDER=noop` (the reranker that keeps the vector order, Day 2) → the same numbers.
3. The reranker earns its place if Recall@6 / MRR go up by more than the noise, **and** the extra latency is acceptable.

- **Change one variable at a time.** Changing the reranker *and* the chunk size together makes the difference impossible to explain.
- **Small sets are noisy:** with 20 questions, one question flipping moves Recall by **5 percentage points**. Treat small differences as noise.
- **The code is ready for this:** `retrieve()` keeps each chunk's **`vector_rank`** and **`rerank_score`**, exactly so you can see what the reranker moved.
- **The same method tunes 40 → 6:** try 20 / 40 / 80 candidates and 4 / 6 / 8 final chunks; plot Recall@6 against p95, and pick the knee.
- **The one measurement that exists:** the reranker **model** choice. `bge-reranker-v2-m3` scored 7 chunks in **11.4 s** on CPU; `bge-reranker-base` did it in **1.9 s** (about 6× faster), so base was chosen (Day 2). That is a speed measurement, not a quality one.

## 4.7 Debugging a wrong answer: the ladder (★ "the bot gave a wrong answer — how do you debug it?")

**Don't start by changing the prompt.** Walk the pipeline **in order**, and stop at the first step where the right information is missing. Each step has a different fix.

| # | Ask | How to check | If it fails here → likely fix |
|---|---|---|---|
| 0 | Is it the right bot and the answer really in the docs? | The bot's documents; the scope | Wrong bot / missing document — not an AI bug |
| 1 | Did ingestion work? | Document status READY, chunk and page counts; FAILED reason | Scanned PDF (no OCR), encrypted file → re-upload a text PDF |
| 2 | Is the fact in a chunk, in one piece? | Find the chunk text in Qdrant (payload `text`) | **Chunking** cut it in half → chunk size / overlap, or better splitting |
| 3 | Was the chunk in the **top 40**? | Run `retrieve()` with logging; check `vector_rank` | **Embedding / retrieval** miss → hybrid search for codes and names, query rewriting, a better embedder |
| 4 | Did it survive to the **top 6**? | Compare `vector_rank` and `rerank_score` | **Reranker** pushed it out → more final chunks, another reranker |
| 5 | Did it fit in the prompt? | The context limit is **3,000 tokens** | Budget cut it → fewer but better chunks, smaller chunks |
| 6 | Did the LLM use it correctly? | Read the full prompt and the answer; check the **saved citations** | **Generation** → prompt wording, a stronger model, lower temperature |
| 7 | Was it a follow-up question? | The previous turn | The **follow-up rule** (simple, not an LLM rewrite) missed context → query rewriting |

**The key split to say:** *"First I decide whether it's a **retrieval** failure — the right chunk never reached the model — or a **generation** failure — the chunk was there and the model misused it. They have completely different fixes."*

**Then turn the bug into a test:** add the question and its gold chunk to the eval set, so the fix is measured and the bug can't silently come back (a **regression** test).

## 4.8 Scaling: what happens with 10,000 customers (★ "how would this handle 10,000 customers?")

Think in **layers**, and name the **first bottleneck** honestly.

| Layer | Why it scales | What breaks first / what to do |
|---|---|---|
| **API (FastAPI)** | **Stateless**: no user state in the process. The rate limiter lives in **Redis** precisely so several processes share it. Run N copies behind a **load balancer** | The models running **inside** the API process (next row) |
| **Embedding + reranking** | — | **The real bottleneck.** bge-small and the reranker run on **CPU in the API process**. Move them to a separate model service on a **GPU**, or use a hosted reranker (the factory already lists a `cohere` reranker option), or rerank fewer candidates |
| **Qdrant** | **One collection** with **payload indexes** on `org_id` / `chatbot_id` (Day 4) — the documented pattern for many small tenants. Qdrant can be sharded and replicated | Memory for vectors; a few huge tenants may deserve their own collection (Day 4's trade-off) |
| **Postgres** | The DB connection is **released before the LLM call**, so one chat holds a connection for milliseconds, not seconds. The usage counter is **one row per org per month**, so different orgs never wait on each other's lock | Connection count → a connection pooler; read replicas for dashboards; hosted Postgres (Neon, planned) |
| **Celery workers** | Add workers horizontally; `prefetch=1` spreads big documents evenly | GPU workers for embedding large uploads |
| **LLM provider** | Gemini → Groq **fallback** (Day 3) | The provider's own rate limits and cost → per-org quotas (already there), caching |

**"Bigger documents"** (a 500-page PDF): batches of **64** chunks, embed and store together (flat memory, Day 2); 25 MB upload limit; 25-minute soft time limit. **"More traffic"**: rate limit + caps protect cost; caching protects latency.

## 4.9 What I would add next (★ "what would you do differently?")

Pick 3 and say **why** each, not just the name:

1. **An evaluation set in CI** — first, because every other improvement needs a number to prove it helped. *"If I started again, I'd write the 20 questions on day one."*
2. **Hybrid search** = dense vectors **+ keyword search (BM25)**, results merged with **RRF** (Reciprocal Rank Fusion: add up `1/(k + rank)` from each list). Dense embeddings blur exact strings: a product code like `SKU-4471` or a person's name can be missed. Keyword search catches them.
3. **LLM query rewriting** for follow-ups: *"and the price?"* → *"What is the price of the Runner X shoe?"*. Today a cheap rule prepends the previous question; an LLM rewrite is more accurate but adds latency and cost.
4. **Caching**: an embedding cache for repeated questions; an answer cache per bot for identical questions (must be **scoped per bot** and **cleared when documents change**, or it serves stale or cross-tenant answers).
5. **OCR** for scanned PDFs, a **multilingual reranker on a GPU**, **Postgres row-level security** (Day 4), **Celery Beat** for scheduled tasks, and **deployment** (Phase 7).

## 4.10 Gotchas for Topic 3

1. **Quoting an accuracy number you never measured** → the interviewer asks how, and you have nothing.
2. **Writing eval questions after seeing the results** → the set just confirms what you built.
3. **Changing two things between runs** → the difference can't be explained.
4. **Calling hit rate "recall" without saying the labels are single-gold.**
5. **Reporting the average latency** → hides the tail.
6. **Averaging p95s** across servers or days → meaningless.
7. **Measuring with cold models** → load time swamps everything.
8. **Debugging by editing the prompt first** → most wrong answers are retrieval failures.
9. **"Just add more servers"** → the CPU models in the API process are the bottleneck, not the web server.
10. **An answer cache that isn't scoped per bot** → a cross-tenant leak through the cache.

---

# PART 5 — Interview question bank (questions only)

> **Claude:** ask from here. The first question of each topic is the **CV opener**. Choose the others so that every ★ keyword is covered. "Follow-ups" are suggestions; base the real follow-up on what the user actually said. Model answers are in Part 6, with the same numbers.

## 5.0 Warm-up — Day 4 recap (5 minutes, before Topic 1)

Ask all four, one at a time. Short feedback only (score, one fix, move on). Answers in Part 6.0.

| # | Question |
|---|---|
| W1 | "Where does `org_id` come from for a dashboard user, and for a website visitor?" |
| W2 | "In your isolation tests, why is the same sentence stored in every tenant?" |
| W3 | "The ingestion worker dies halfway through a document. What happens, and why is it safe?" |
| W4 | "One org asks for another org's bot by ID. Which status code, and why that one?" |

## 5.1 Topic 1 — Metering and rate limiting

| # | Question | ★ Keyword | Likely follow-ups |
|---|---|---|---|
| **1.1** | **CV opener:** "Your CV says *per-org metering with 100/2K/10K monthly caps*. How do you count messages?" | per-org metering, caps | "When do you count — before or after the answer?" · "What if the LLM fails?" |
| **1.2** | **CV opener:** "Your CV says *token-bucket rate limiting at 20 requests per minute per key*. Explain the algorithm." | token bucket | "What does burst mean?" · "How many can get through in the first minute?" |
| **1.3** | "An org has 1 message left. 100 requests arrive at the same moment. What happens?" (**must ask**) | per-org metering | "What is a lost update?" · "How did you test it?" |
| 1.4 | "Why reserve before the work instead of counting after? What does it cost you?" | per-org metering | "The client disconnects mid-answer. Refund or not?" |
| 1.5 | "Token bucket vs fixed window vs sliding window?" | token bucket | "Why not a fixed window — it's simpler." |
| 1.6 | "Why do you need both a monthly cap and a rate limit?" | both | "Why are they stored in different databases?" |
| 1.7 | "Redis goes down. What happens to rate limiting? Fail open or fail closed?" | token bucket | "What is a circuit breaker?" · "What's the cost of failing open?" |
| 1.8 | "A customer upgrades from Free to Pro mid-month. When does the new cap apply? And a downgrade?" | caps | "Why not store the limit on the usage row?" |
| 1.9 | "Why does the bucket maths run inside Redis as a Lua script?" | token bucket | "Why not GET then SET?" |
| 1.10 | "Why per key and not per IP address?" | per key | "What's the weakness of per-key only?" |

## 5.2 Topic 2 — Billing and the widget

| # | Question | ★ Keyword | Likely follow-ups |
|---|---|---|---|
| **2.1** | **CV opener:** "Your CV says the chatbot is *embeddable with a single script tag*. How does that work?" | single script tag | "What's inside `loader.js`?" |
| 2.2 | "Why an iframe? Why not just insert your HTML into their page?" | single script tag | "Then why a shadow root as well?" |
| 2.3 | "How do webhooks work? How do you know the request really came from Stripe?" | — | "Why the raw body?" · "What stops a replay?" |
| 2.4 | "What if the same webhook arrives twice? Or in the wrong order?" | — | "Why not SELECT first to check?" |
| 2.5 | "Why does the plan change only from the webhook, not when the user comes back from Checkout?" | caps | "How do you link the payment to the org?" |
| 2.6 | "What did you build in the Next.js frontend?" | Next.js | "Where is the login check?" |
| 2.7 | "Tell me about a hard bug you fixed in this project." (STAR, the Stripe bug) | — | "How would you stop that class of bug?" |

## 5.3 Topic 3 — Evaluation, debugging and scaling

| # | Question | ★ Keyword | Likely follow-ups |
|---|---|---|---|
| **3.1** | **CV opener:** "Your CV has no accuracy number for this project. How do you know it works?" (**must ask**) | (line 3) | "How many questions would you use?" |
| 3.2 | "What is Recall@k? What is MRR? Why both?" | — | "Why k = 6?" · "Recall or precision — which matters more in RAG?" |
| 3.3 | "How would you prove the reranker actually helps?" | two-stage retrieval | "How would you tune 40 and 6?" |
| **3.4** | "A customer says the bot gave a wrong answer. How do you debug it?" (**must ask**) | — | "Retrieval or generation — how do you tell?" |
| 3.5 | "What is p95 latency, and why not report the average?" | — | "What is time-to-first-token?" |
| 3.6 | "How would this system handle 10,000 customers?" | — | "What breaks first?" |
| 3.7 | "A user asks about product code SKU-4471 and the bot says it doesn't know, but it's in the catalogue. Why, and how would you fix it?" | — | "What is RRF?" |
| 3.8 | "What would you do differently, or add next?" | — | "Which one first, and why?" |

## 5.4 Rapid fire (10 minutes, short answers, ★ first)

1. Plan caps for Free, Pro, Business?
2. Rate limit numbers: rate and burst?
3. Rate limit scope for the widget? For the playground?
4. Where is the monthly count stored? Where is the bucket stored?
5. Reserve before or count after?
6. When is a reservation refunded? When is it not?
7. The SQL shape of the increment?
8. Name the race condition it prevents.
9. Status code and error name for a plan-limit refusal? For a rate-limit refusal?
10. The usage period format, and which time zone?
11. Bucket starts empty at t = 0, refills one token every 3 s, capacity 10. Requests at t = 15, 16, 17 s: allowed? Tokens after each?
12. If Redis is down, what does the limiter do, and why is that safe?
13. Circuit breaker cooldown, and Redis timeout?
14. What does `loader.js` put on the page?
15. Why `fetch()` and not `EventSource` in the widget?
16. Which header carries the host page's origin, and why is it needed?
17. Which code is the only writer of `organizations.plan`?
18. Three things the webhook signature check verifies?
19. What does the `webhook_events` table do, and what is its primary key?
20. Define Recall@k and p95 in one sentence each.

---

# PART 6 — Model answers

> **Read these only after you have answered.** They are written to be **spoken**: first person, plain English, about 30–60 seconds each. Don't memorise word for word; remember the **order of ideas**.

## 6.0 Warm-up answers (Day 4 recap)

**W1 —** "Never from the request. For a dashboard user, I verify the Clerk JWT, read Clerk's org ID, and look up my own organization row to get my UUID. For a website visitor, I look up the public bot key in Postgres, which gives exactly one chatbot and its organization. The chat body has no org or bot field."

**W2 —** "So the vectors are identical. If the filter were missing, the other tenant's chunk would score exactly as high and come back. Only the filter can keep it out, so the test can't pass for the wrong reason."

**W3 —** "Celery uses late acknowledgement, so the message is confirmed only after the task finishes. If the worker dies, the message goes back to the queue and runs again. That's safe because ingestion is idempotent: point IDs are UUIDv5 from org, bot, document and chunk number, so the re-run overwrites instead of duplicating."

**W4 —** "404. The query loads the bot by ID **and** the caller's org, so another org's bot is simply not found. A 403 would confirm the ID exists."

## 6.1 Topic 1 answers

**1.1 — How do you count messages?**
> "Each org has one usage row per month in Postgres, keyed by org and a 'year-month' string in UTC. On every chat message, after the rate limit and before calling the LLM, I reserve one message with a single atomic SQL statement: UPDATE … SET messages_used = messages_used + 1 … RETURNING the new value. If the new value is over the plan's limit — 100, 2,000 or 10,000 — I undo it in the same transaction and return a 429 with the numbers and the reset date. If the answer then fails, I refund the message. The limit is read from the org's plan on every request, so an upgrade takes effect on the next message."

*Follow-up — "What if the LLM fails?"* → "The reservation is refunded with `release_message`, which never goes below zero and never creates a row. Otherwise a provider outage would spend the customer's quota on answers they never got."

**1.2 — The token bucket.**
> "Each widget key has a bucket that holds up to 10 tokens and refills at 20 per minute, so one token every 3 seconds. Each request takes one token; with no token, it gets a 429 with a Retry-After header. There's no timer: the state is just the token count and the last time I looked, and on each request I compute tokens = the minimum of capacity and old tokens plus elapsed time times the rate. So a visitor can send a burst of 10, then one every 3 seconds. In the first minute at most 30 get through; after that, 20 a minute. The maths runs in Redis as a Lua script so it's atomic across all API processes."

*Follow-up — "Why allow a burst?"* → "Real chat is bursty: ask, read, then two quick follow-ups. A strict one-every-3-seconds would refuse normal users. The bucket allows the burst and still bounds the long-run rate."

**1.3 — 100 requests at 1 message left.** (must ask)
> "Exactly one is served. Each request runs the same single UPDATE that adds one and returns the new value. Postgres locks the row during the update, so the 100 updates run one after another, not in parallel. The first gets 100, which is within the limit, so it's allowed. Each of the other 99 gets 101, so it subtracts one again in the same transaction, commits, and returns a 429. The design avoids the lost update — if I read the count into Python and wrote it back, all 100 could read 99 and all be allowed. A single-threaded test can't reproduce a race, so one test checks the source uses the database-side increment; honestly, I haven't run a real concurrent load test against Postgres."

*Follow-up — "What is a lost update?"* → "Two requests read the same value, both compute a new one, and the second write overwrites the first. One increment disappears, so one message is served free."

**1.4 — Reserve before, and the cost.**
> "If I counted after the answer, every parallel request would check the counter before any of them finished, so a client at its cap could get many free answers. Reserving first means the over-cap requests are refused while the first one is still generating. The cost is that I must refund when the answer doesn't happen — every provider failed, or the client left before the first token. If the client disconnects in the middle of the answer, I don't refund: the tokens were generated, and refunding would let people get free answers by hanging up just before the end."

**1.5 — Token bucket vs windows.**
> "A fixed window counts requests per calendar minute. It's simple but wrong at the edges: 20 requests at 11:59:59 and 20 at 12:00:00 is 40 in one second, all allowed. A sliding window log stores every request's timestamp and counts the last 60 seconds — exact, but it stores one entry per request per key. The token bucket needs only two numbers per key, allows a deliberate burst, and still bounds the long-run rate, so it's the usual choice for API rate limits."

**1.6 — Why both?**
> "They protect different things over different time scales. The monthly cap protects the customer's budget and our LLM bill — it's per org, it must be exact and durable, so it's in Postgres. The rate limit protects against a flood right now — per widget key, it must be fast and shared by all API processes, so it's in Redis. Without the rate limit, someone who copied a public key could burn a customer's whole month in a minute. Without the cap, a slow, steady abuser stays under the rate limit and never stops."

**1.7 — Redis down.**
> "The limiter fails open, loudly. It falls back to an in-process bucket with the same maths and logs one warning. That's acceptable because the money is protected by the monthly cap in Postgres, which a Redis outage doesn't affect; failing closed would take every chatbot offline to protect a budget that's already protected. To stop it making requests slower, the Redis call has a 0.25-second timeout with no retries, and a circuit breaker skips Redis for 30 seconds after a failure, then probes again. The cost is that with N API processes the real limit becomes N times 20 during the outage — still bounded. For security checks like authentication I'd fail closed instead."

*Follow-up — "What is a circuit breaker?"* → "After a failure, you stop calling the broken dependency for a cooldown period and use a fallback straight away, so every request doesn't pay the timeout. After the cooldown, one request tries again; if it works, you go back to normal."

**1.8 — Upgrade and downgrade.**
> "The limit is never copied onto the usage row; it's read from the organization's plan on every request. So when the Stripe webhook changes the plan to Pro, the very next message is checked against 2,000. If I'd stored the limit on the row, the customer would stay capped at 100 for the rest of the month after paying. On a downgrade below current usage — say Pro with 500 used goes to Free — the next message is refused, not a crash, and 'remaining' is clamped at zero so the dashboard never shows a negative number."

**1.9 — Lua in Redis.**
> "The bucket has to be shared by all API processes, so it lives in Redis. But read-refill-spend-write from Python has the same lost-update race as the counter: two processes read one token, both allow, both write zero. Redis runs a Lua script as one atomic step, so those four operations can't interleave. I pass the current time in from Python so tests can control the clock, and tokens come back in thousandths because Redis turns Lua numbers into integers."

**1.10 — Per key, not per IP.**
> "The key is the credential being abused, and it maps to one bot and one budget. IPs are a poor identity: many real visitors share one office or mobile-network IP, and an attacker can rotate IPs cheaply. In Redis I use a fingerprint of the key, not the raw key. The weakness of per-key only is that one abuser can use up a site's 20 per minute and slow down real visitors; the next step would be a second, per-visitor limit inside each key."

## 6.2 Topic 2 answers

**2.1 — Single script tag.**
> "The customer pastes one script tag that points to `loader.js` on my API, with their public bot key in a data attribute. The loader reads its own URL to find the API, so the snippet never goes stale. It draws a chat button inside a shadow root, so the site's CSS can't break it, and it creates an iframe that loads the chat UI from my API. The iframe talks to the loader with postMessage, checking the origin. The chat UI fetches its config and streams answers using the bot key. Everything runs inside one function, so nothing leaks into the customer's global scope, and a second copy of the snippet is ignored."

**2.2 — Why an iframe (and a shadow root).**
> "The customer's page has CSS and JavaScript I can't predict. If I inserted HTML directly, a rule like `button { width: 100% }` would break it, and their scripts could read the conversation. An iframe is a separate document on my origin: separate CSS, separate JavaScript, and the browser stops their page from reading inside it. But an iframe isn't good for a small floating button, so the button lives in a shadow root, which isolates CSS but not scripts. Two tools for two halves."

**2.3 — Webhooks and the signature.**
> "A webhook is Stripe calling my server when something happens, like a completed payment, instead of me polling. Anyone can call that URL, so the signature is the authentication. Stripe signs the raw body with an HMAC-SHA256 using a webhook secret only we share. I read the raw bytes — re-serialised JSON wouldn't match — and verify with Stripe's library, which compares in constant time and rejects timestamps older than five minutes, so a captured request can't be replayed. A missing or bad signature gets a 400 and I don't log the body."

**2.4 — Duplicates and order.**
> "Stripe delivers at least once, so duplicates are normal, often in parallel. I keep a `webhook_events` table whose primary key is Stripe's event ID. Inserting the ID is the check: a second delivery fails the unique key, rolls back and returns 200. A SELECT first would leave a gap where two parallel copies both pass. The claim and the plan change are in one transaction, so a failure leaves the event unclaimed and Stripe's retry works. For ordering, I don't trust the event body: I re-read the subscription's current state from Stripe and apply that, so an old 'updated' arriving after a 'deleted' can't bring a cancelled plan back."

**2.5 — Why only the webhook.**
> "The success redirect proves nothing: anyone can type that URL, and the tab can be closed on the payment page. Only Stripe knows whether money moved. So the checkout endpoint only creates a Stripe session and writes nothing; the verified webhook is the only code that writes the plan. The payment is linked to the org with `client_reference_id`, which I set from the verified Clerk token, never from the request body — otherwise someone could pay once and upgrade another org."

**2.6 — Next.js.**
> "The dashboard is Next.js 16 with the App Router, React 19, Tailwind and shadcn components, and Clerk for login. Today the real parts are sign-in, sign-up and organization selection, the app shell, the billing page with Checkout and the customer portal, and the embed snippet. The chatbots, conversations and usage pages are still placeholders; the backend APIs for them exist. The login check lives in the dashboard layout, not only in middleware, and the FastAPI backend verifies the JWT on every call anyway."

**2.7 — The bug story.** See section 3.10. Score it on: all four STAR parts, the root cause stated precisely (`StripeObject` no longer a `dict` from stripe 12; the fake sits above the SDK), the three fixes (the `getattr` helper, the version pin, real-SDK offline tests), and the lesson. *Follow-up — "How would you stop that class of bug?"* → "Contract tests that run the real vendor SDK offline, a pinned major version, and a CI job that runs the adapter tests — which on my machine today can't even run until I install `stripe`."

## 6.3 Topic 3 answers

**3.1 — No accuracy number.** (must ask)
> "That's fair: I don't have an evaluation set yet, so I won't quote a number. My tests prove correctness — isolation, exact caps, idempotent webhooks — not answer quality. Here's how I'd measure it. I'd write about 20 real questions, or more, on a real document set, including unanswerable ones and exact product codes, and label the correct chunk for each before running anything. Then I'd report Recall@6 and MRR for retrieval, groundedness, citation correctness and refusal correctness for answers, and p50 and p95 latency. The system already saves latency, tokens and citations on every message, so most of the raw data is there."

**3.2 — Recall@k and MRR.**
> "Recall@k is the share of correct chunks that made it into the top k I give the LLM. With one gold chunk per question it's really a hit rate: did it appear or not. I use k = 6 because that's exactly what the pipeline gives the model. MRR is the average of one over the rank of the first correct chunk, so position 1 scores 1 and position 4 scores 0.25. Recall says 'is it there?', MRR says 'is it near the top?' — and the top matters because models read the start of the context most reliably. In RAG, recall matters most: the model can ignore a bad chunk, but it can't use one that was never retrieved."

**3.3 — Prove the reranker helps.**
> "An ablation on a fixed eval set. I run it with the real reranker, then change only one line, `RERANK_PROVIDER=noop`, which keeps the vector order, and compare Recall@6, MRR and p95. If quality goes up by more than the noise — with 20 questions, one question is 5 points — and the latency is acceptable, it stays. The retrieval code keeps each chunk's vector rank and rerank score for exactly this. I'd tune 40 and 6 the same way: try a few values, plot recall against p95, and pick the knee."

**3.4 — Debug a wrong answer.** (must ask)
> "I walk the pipeline in order and stop where the right information disappears. First, is the answer really in this bot's documents? Then ingestion: is the document READY, or was it a scanned PDF? Then chunking: is the fact in one chunk or cut in half? Then retrieval: was the chunk in the top 40? Then reranking: did it make the top 6? Then the prompt: did it fit in the 3,000-token context? Only then generation: did the model misuse a chunk it had? The key decision is retrieval failure versus generation failure, because the fixes are completely different. The saved citations show me quickly what the model actually used. Finally I add that question to the eval set, so the fix is measured and can't silently break again."

**3.5 — p95.**
> "p95 is the latency that 95% of requests are faster than — the experience of the slowest one in twenty users. Latency has a long tail, so the average hides it: one 10-second request among 99 fast ones barely moves the mean. I report p50 for the typical case and p95 for the tail; the gap between them shows inconsistency. For streaming, time-to-first-token is what the user feels, so I'd track that too. And I'd never average percentiles across servers — I'd merge the raw samples."

**3.6 — 10,000 customers.**
> "The API is stateless and the rate limiter is in Redis, so I can run many API copies behind a load balancer. Qdrant uses one collection with payload indexes on org and bot, which is the pattern for many small tenants, and it can be sharded. Postgres connections are released before the LLM call, and the usage counter is one row per org per month, so orgs don't block each other. Celery workers scale horizontally. The first real bottleneck is that the embedder and the reranker run on CPU inside the API process — I'd move them to a GPU model service or a hosted reranker. After that, LLM provider limits and cost, which the per-org caps and caching help with."

**3.7 — SKU-4471 not found.**
> "Dense embeddings capture meaning, but they blur exact strings like product codes and names, so the right chunk may never reach the top 40. The fix is hybrid search: run a keyword search like BM25 alongside the vector search and merge the two ranked lists with Reciprocal Rank Fusion, which adds one over k plus the rank from each list. Codes and names then come from the keyword side. My system is dense-only today, so this is a known gap and the first retrieval improvement I'd make."

**3.8 — What next.**
> "First, an evaluation set in CI, because every other change needs a number to prove it helped — if I started again, I'd write those questions on day one. Second, hybrid search, for exact codes and names. Third, LLM query rewriting for follow-ups, replacing my simple rule. Then caching scoped per bot, OCR for scanned PDFs, a multilingual reranker on a GPU, row-level security in Postgres, and deployment."

## 6.4 Rapid-fire answers

1. 100 / 2,000 / 10,000 messages a month.
2. 20 per minute (one token every 3 s), burst (capacity) 10.
3. Widget: per bot key (a SHA-256 fingerprint). Playground: per org.
4. Monthly count: Postgres (`usage_records`). Bucket: Redis.
5. Reserve before the work.
6. Refunded when the answer fails or the client leaves before the first token. Not refunded on a mid-answer disconnect.
7. `UPDATE … SET messages_used = messages_used + 1 … RETURNING messages_used`.
8. The lost update.
9. Both 429: `plan_limit_reached` (with `resets_at`) / `rate_limited` (with `Retry-After`).
10. `"YYYY-MM"`, UTC.
11. t = 15: 5 tokens → allowed → 4. t = 16: 4.33 → allowed → 3.33. t = 17: 3.67 → allowed → 2.67. All three allowed.
12. Fails open to a per-process bucket and logs a warning; safe because the money (monthly cap) is in Postgres.
13. 30 seconds; 0.25 seconds.
14. A launcher button in a shadow root, and an iframe with the chat UI.
15. `EventSource` can only GET and can't send headers; the chat needs POST and `X-Bot-Key`.
16. `X-Widget-Origin`: the iframe's requests to our API are same-origin, so the browser sends no `Origin` header.
17. The Stripe webhook handler (`core/billing.py` via `POST /billing/webhook`).
18. The HMAC over the raw body (with our webhook secret), compared in constant time, and the timestamp within 5 minutes.
19. A ledger of processed events, so a duplicate is applied once; primary key = Stripe's event ID.
20. Recall@k: the share of correct chunks found in the top k. p95: the latency 95% of requests are faster than.

---

# PART 7 — Code drill solutions

**How these were tested:** the solutions below were saved in one file and run with `pytest`, using the project's Python (`backend\.venv\Scripts\python.exe -m pytest test_drills.py`). **9 tests passed.** No server, Docker, Redis or Postgres was needed: the SQL drill used **SQLite in memory** (version 3.45, which supports `RETURNING`).

## Drill 1 (Topic 1) — The atomic reserve + the token bucket (8–10 minutes)

**Task (a):** Write `reserve_message(db, org_id, period, limit)`: add one message with **one** SQL statement that returns the new count; create the row if it is the first message of the month; if the new count is over the limit, undo it and raise.

**Solution (a):**

```python
class PlanLimitExceeded(Exception): ...

def reserve_message(db, org_id: str, period: str, limit: int) -> int:
    row = db.execute(
        "UPDATE usage_records SET messages_used = messages_used + 1 "
        "WHERE org_id = ? AND period = ? RETURNING messages_used",
        (org_id, period)).fetchone()
    if row is None:                       # first message this month: create the row
        row = db.execute(
            "INSERT INTO usage_records (org_id, period, messages_used) "
            "VALUES (?, ?, 1) RETURNING messages_used", (org_id, period)).fetchone()
    used = row[0]
    if used > limit:                      # one past the cap: undo in the SAME transaction
        db.execute("UPDATE usage_records SET messages_used = messages_used - 1 "
                   "WHERE org_id = ? AND period = ?", (org_id, period))
        db.commit()
        raise PlanLimitExceeded(f"{used - 1}/{limit} used")
    db.commit()                           # commit BEFORE the slow LLM call
    return used
```

(Tested: 100 reservations pass on a 100 limit, the 101st raises and the stored count stays **100**; two orgs are counted separately.)

**Task (b):** Write a token bucket: `allow(key)` returns True or False; capacity 10, 20 per minute; lazy refill; time comes from an injected clock.

**Solution (b):**

```python
class TokenBucket:
    def __init__(self, per_minute=20, burst=10, clock=time.monotonic):
        self.rate = per_minute / 60.0          # tokens per second
        self.capacity = burst
        self.clock = clock
        self.buckets = {}                      # key -> (tokens, last_seen)

    def allow(self, key: str) -> bool:
        now = self.clock()
        tokens, last = self.buckets.get(key, (self.capacity, now))   # new key: full
        tokens = min(self.capacity, tokens + (now - last) * self.rate)  # lazy refill
        allowed = tokens >= 1
        if allowed:
            tokens -= 1
        self.buckets[key] = (tokens, now)
        return allowed
```

(Tested with a fake clock: 10 allowed then refused; after 3 seconds exactly one more; two keys have separate buckets.)

**Explain aloud:** "The counter is changed by the database in one statement, so two parallel requests can't both read 99 and both write 100 — that's the lost update. Postgres locks the row, so they run one after another. If it's the first message of the month, I insert the row; in the real code a unique constraint on org and period catches two first messages racing, and I retry as an update inside a savepoint. If the new count is over the limit, I subtract one in the same transaction and raise, so the stored number is exactly the messages served. I commit before the LLM call so the lock isn't held for seconds. For the bucket, there's no timer: on each request I add the elapsed time times the rate, cap it at the capacity, and spend one token if there is one. In production this runs in Redis as a Lua script, so it's atomic across processes."

**Checklist (score /5):**

| Points | What must be there |
|---|---|
| 1 | The increment is computed **by the database** (`SET x = x + 1 … RETURNING`), not read into Python |
| 1 | Over the limit → **undo** and raise, so a refusal doesn't consume quota |
| 1 | The first-message case (create the row) is handled |
| 1 | The refill line: `min(capacity, tokens + elapsed * rate)`, and a new key starts **full** |
| 1 | Clear spoken explanation: lost update, row lock, why atomic, why commit early |

**Common mistakes:** `SELECT` then `UPDATE` (the race); `used >= limit` refusing the 100th message (off-by-one: the check is `used > limit` **after** incrementing); forgetting the undo, so refusals eat quota; a new bucket starting at 0 (every first request refused); a refill with no `min`, so a key idle for an hour gets 200 tokens.

## Drill 2 (Topic 2) — The webhook steps (spoken, 3 minutes)

**Task:** Say the steps in order. Code is optional.

**The steps (score one point per group, /5):**

1. Read the **raw body bytes**; no `Stripe-Signature` header → **400**.
2. **Verify** the HMAC-SHA256 over the raw body with the webhook secret, in **constant time**, with the **5-minute** timestamp tolerance; bad → **400**, don't log the body.
3. Ignore event types we don't handle (**200**). **Claim** the event ID by **inserting** it into `webhook_events` (primary key); duplicate → **200**, nothing applied.
4. **Find the org** (Stripe customer ID, or `client_reference_id` on the first event), then **re-read the subscription from Stripe**; decide the plan from **status first, then price**.
5. Write the subscription mirror and **`organizations.plan`**; **one commit** for the claim and the change; return **200**. (Unknown price → 500, so the retry works after the config is fixed.)

**Optional code (tested):**

```python
def verify(payload: bytes, header: str, now: int, tolerance: int = 300) -> None:
    parts = dict(item.split("=", 1) for item in header.split(","))   # "t=...,v1=..."
    ts = int(parts["t"])
    expected = hmac.new(SECRET, f"{ts}.".encode() + payload, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, parts["v1"]):    # constant-time compare
        raise ValueError("bad signature")
    if abs(now - ts) > tolerance:                         # an old, captured payload
        raise ValueError("timestamp outside tolerance")

def handle_webhook(db, payload, header, event_id, now) -> str:
    verify(payload, header, now)                          # 1. raw bytes, first
    try:                                                  # 2. the INSERT is the check
        db.execute("INSERT INTO webhook_events (id) VALUES (?)", (event_id,))
    except sqlite3.IntegrityError:
        db.rollback()
        return "duplicate"
    db.execute("UPDATE orgs SET plan = 'pro' WHERE id = 'A'")   # 3. apply
    db.commit()                                           # claim + effect, ONE commit
    return "applied"
```

(This is a simplified version of what `stripe.Webhook.construct_event` does, for understanding; the project uses Stripe's library, never hand-written verification. Tested: the same event twice → `applied` then `duplicate`; a tampered body raises and the plan stays `free`; a payload 301 seconds old is rejected.)

**Explain aloud:** "I verify before I do anything, over the raw bytes, with a constant-time compare and a time window so an old payload can't be replayed. Then the insert of the event ID is my duplicate check — the database's unique key decides, so two parallel copies can't both pass. The claim and the plan change commit together. In the real handler I also re-read the subscription from Stripe instead of trusting the event, so the order of events doesn't matter."

## Drill 3 (Topic 3) — Recall@k and MRR (8 minutes)

**Task:** You have, for each question, the list of retrieved chunk IDs (best first) and the one correct chunk ID. Write `recall_at_k(results, gold, k)`. If time allows, `mrr(results, gold)`.

**Solution:**

```python
def recall_at_k(results: list[list[str]], gold: list[str], k: int) -> float:
    hits = sum(1 for got, want in zip(results, gold) if want in got[:k])
    return hits / len(gold)

def mrr(results: list[list[str]], gold: list[str]) -> float:
    total = 0.0
    for got, want in zip(results, gold):
        if want in got:
            total += 1 / (got.index(want) + 1)      # rank is 1-based
    return total / len(gold)

results = [["c1", "c7", "c3"], ["c9", "c2", "c4"], ["c5", "c6", "c8"]]
gold = ["c1", "c4", "c0"]
recall_at_k(results, gold, k=3)   # 2/3
recall_at_k(results, gold, k=1)   # 1/3
mrr(results, gold)                # (1 + 1/3 + 0) / 3 ≈ 0.44
```

(Tested: exactly these three values.)

**Explain aloud:** "For each question I check whether the correct chunk is in the first k results, and average over questions. With one gold chunk per question this is really a hit rate, and I'd say so. MRR takes one over the position of the correct chunk — position 1 gives 1, position 3 gives a third, missing gives 0 — and averages, so it rewards putting the right chunk near the top. In my project I'd run this with k = 6, then flip `RERANK_PROVIDER` to `noop` and compare."

**Checklist (score /5):**

| Points | What must be there |
|---|---|
| 1 | Only the **first k** results are checked (`got[:k]`) |
| 1 | Averaged over **questions** (divide by the number of questions) |
| 1 | MRR uses a **1-based** rank (`index + 1`) |
| 1 | A missing gold chunk adds **0** to MRR (no crash on `.index`) |
| 1 | Spoken: hit rate vs recall, why k = 6, how it's used for the reranker ablation |

**Common mistakes:** checking the whole list instead of the top k; `1 / index` (0-based → division by zero at the top); calling `.index` without checking membership (`ValueError`); dividing by the number of hits instead of the number of questions.

---

# PART 8 — Numbers and honest limits (Day 5)

## 8.1 Numbers to know

| Number | Meaning | Where in code |
|---|---|---|
| **100 / 2,000 / 10,000** (CV) | Messages per month: Free / Pro / Business | `db/tables.py` (`PLAN_LIMITS`) |
| 1 / 5 / 20 | Chatbots allowed per plan | `db/tables.py` |
| 5 / 100 / 1,000 | Documents allowed per plan | `db/tables.py` |
| **20** (CV) / 10 | Rate limit per minute / burst (bucket capacity) | `config.py` |
| 3 s | One token refills every 3 seconds (60 / 20) | — |
| 30 | Max messages in the first minute from a full bucket (10 + 20) | — |
| `"YYYY-MM"`, UTC | Usage period key | `core/metering.py` |
| 1 | Usage rows per org per month (`uq_usage_org_period`) | `db/tables.py` |
| 429 | Both refusals: `plan_limit_reached` / `rate_limited` | `api/chat.py` |
| `rl:` | Redis key prefix for buckets | `security/rate_limit.py` |
| 300 s | Idle bucket expiry in Redis | `security/rate_limit.py` |
| 0.25 s | Redis timeout for one rate-limit check | `security/rate_limit.py` |
| 30 s | Circuit-breaker cooldown after a Redis failure | `security/rate_limit.py` |
| 10,000 | Max buckets in the in-process fallback (LRU) | `security/rate_limit.py` |
| 16 | Hex characters of the key fingerprint used as the bucket name | `security/bot_key.py` |
| 43 s | Test-suite time caused by redis-py's default retries, before the fix | `LEARNING.md` |
| 4 | Stripe event types handled | `core/billing.py` |
| 5 min | Stripe signature timestamp tolerance (replay window) | Stripe library, `providers/billing/stripe_billing.py` |
| 3 days | How long Stripe retries a non-2xx webhook | `api/billing.py` docstring |
| 3 | Statuses that keep the paid plan: active, trialing, past_due | `db/tables.py` |
| `>=15,<16` | Stripe SDK version pin | `pyproject.toml` |
| 4242 4242 4242 4242 | Stripe test card (test mode, no real money) | `providers/billing/stripe_billing.py` |
| 4 | Widget static files (loader.js, frame.html, frame.css, frame.js) | `api/widget.py` |
| 300 s | Cache time for widget files | `api/widget.py` |
| 4 / 20 | Max suggested questions / max allowed domains | `core/widget.py` |
| 23 · 9 · 39 · 29 | Test cases: limits · rate_limit · billing · widget (100 together, all pass) | `backend/tests/` |
| **175** | Tests passing on this machine today (+ `test_stripe_provider.py` can't run) | `backend/tests/` |
| ~20 | Smallest useful eval set (questions) | `LEARNING.md` |
| 5 points | How much Recall moves when one of 20 questions flips | — |
| 11.4 s vs 1.9 s | Reranking 7 chunks on CPU: v2-m3 vs base | `providers/rerank/bge_local.py` |
| 3,000 / 800 | Context / answer token limits (debugging step 5) | `core/generation.py` |
| `latency_ms`, `tokens_in/out`, citations | Saved on every message — raw material for p50/p95 | `db/tables.py` |

## 8.2 Honest limits (say them before the interviewer finds them)

- **No evaluation set, no quality numbers.** Don't quote Recall or accuracy for Multi-Mind. Say how you would measure it (Part 4).
- **The concurrency guarantee is by design, not by load test.** It rests on one SQL statement and a unique constraint; the tests run on SQLite, and one test checks the source code. There is no concurrent load test against real Postgres.
- **The rate limiter fails open.** During a Redis outage the limit becomes N × 20 per minute with N API processes. Chosen on purpose; the money is in Postgres.
- **Per-key limit only.** One abuser can use up a site's 20 per minute; there is no per-visitor limit inside a key.
- **The domain allowlist only stops browsers.** A script can send any header. The rate limit and the cap bound the damage.
- **Stripe is in test mode**, and `test_stripe_provider.py` can't run on this machine (`stripe` not installed in `.venv`). Install the dependencies and run the full suite before the interview; quote the number you see.
- **`webhook_events` grows forever**: a 30-day cleanup is planned, not scheduled.
- **The dashboard is partly built.** Real: Clerk sign-in/up, org selection, shell, Billing, the embed snippet. **"Coming soon"**: Chatbots (4.1), Conversations (4.4), Usage (4.6), model/retrieval/team Settings (4.5). The CV line *"a support chatbot in minutes"* is true of the backend flow; **decide before the interview how you will demo bot creation and upload** without those screens, and say it plainly if asked.
- **Dense search only** (no hybrid), **a simple follow-up rule** (no LLM rewrite), **no caching**, **CPU models in the API process**.
- **Token counts are estimates** (about 4 characters per token); nothing is billed on them — billing counts **messages**.
- **Not deployed** (Phase 7).

---

# PART 9 — Glossary (new terms used today)

Terms already defined on Days 1–4 (RAG, chunk, embedding, Qdrant, payload, idempotent, SSE, time-to-first-token, Celery, Redis, JWT, Clerk, bot key, fingerprint, `acks_late`, jitter, STAR, structural test) are only repeated here when today adds something.

| Term | Plain-English meaning |
|---|---|
| **429 Too Many Requests** | The HTTP status for "slow down" or "limit reached". Used for both the rate limit and the plan cap here. |
| **A/B comparison** | Running the same test twice with one thing changed, to see what that one thing does. |
| **Ablation** | Switching one component off (e.g. the reranker → `noop`) and measuring the difference. |
| **App Router** | Next.js's way of building pages from files in the `app/` folder. |
| **At-least-once delivery** | A promise that a message arrives one or more times — so duplicates must be handled. |
| **Atomic** | Happens as one step that can't be split or interleaved with another request. |
| **BM25** | The classic keyword-search scoring method: rewards rare words that appear in the text. |
| **Burst / capacity** | The most tokens a bucket can hold = how many requests can go through back-to-back (10 here). |
| **Circuit breaker** | After a failure, stop calling a broken service for a cooldown and use a fallback at once; then try again. |
| **Constant-time comparison** | Comparing secrets so the time taken doesn't reveal how many characters matched. |
| **Customer Portal (Stripe)** | Stripe's hosted page where a customer changes card, cancels, or reads invoices. |
| **Entitlement** | What a customer has paid for and is allowed to use (the plan). |
| **Eval set / gold label** | A fixed list of test questions, each with the chunk(s) that truly answer it. |
| **Fail open / fail closed** | When a protection can't run: let traffic through (open) or refuse everything (closed). |
| **Fixed window** | Rate limiting by counting requests per calendar minute; allows double bursts at the boundary. |
| **Groundedness / faithfulness** | Every claim in the answer is supported by the retrieved chunks. |
| **Hit rate@k** | 1 if the one correct chunk is in the top k, else 0, averaged — what "Recall@k" means with one gold chunk. |
| **HMAC** | A signature made by hashing a message together with a shared secret; proves who sent it and that it wasn't changed. |
| **Horizontal scaling** | Handling more load by running more copies, not by buying a bigger machine. |
| **Hybrid search** | Combining vector (meaning) search with keyword (exact word) search. |
| **IIFE** | A JavaScript function that runs immediately, keeping its variables private. |
| **iframe** | A web page embedded inside another page, fully isolated from it (its own CSS, scripts and origin). |
| **IntegrityError** | The database error raised when a constraint (e.g. unique) is broken. |
| **Lazy refill** | Computing the new token count only when a request arrives, from the time passed — no timer. |
| **LLM judge** | A second LLM that grades answers; convenient but slow, costly and noisy. |
| **Load balancer** | A server that spreads incoming requests across several copies of the API. |
| **Lost update** | Two requests read the same value and both write; one change silently disappears. |
| **LRU** | Least Recently Used: when full, throw away the item not used for the longest time. |
| **Lua script (Redis)** | A small program Redis runs as one atomic step. |
| **Metering** | Counting what each customer uses (messages per month here). |
| **MRR** | Mean Reciprocal Rank: the average of 1 / (position of the first correct result). |
| **Next.js** | A React framework for building websites, with file-based pages and server rendering. |
| **NDCG** | A ranking metric for graded relevance (very / partly / not relevant). Overkill here. |
| **Out-of-order delivery** | Events arriving in a different order from when they happened. |
| **p50 / p95 / p99** | Latency that 50% / 95% / 99% of requests are faster than. |
| **Path traversal** | An attack using `../` in a file path to read files outside the intended folder. |
| **Percentile** | The value below which a given percentage of measurements fall. |
| **Polling** | Asking a service repeatedly "anything new?" — the opposite of a webhook. |
| **`postMessage`** | The browser's safe way for a page and an iframe on different origins to send messages. |
| **Precision@k** | The share of the top k results that are relevant. |
| **Race condition** | A bug where the result depends on the timing of parallel operations. |
| **RAGAS** | A popular library for scoring RAG answers (faithfulness, relevance) using an LLM judge. |
| **Rate limiting** | Limiting how many requests one caller can make per unit of time. |
| **`RETURNING`** | SQL that gives back values from the rows an UPDATE or INSERT just changed. |
| **Regression test** | A test added for a fixed bug so it can't come back unnoticed. |
| **Replay attack** | Re-sending a captured valid request later; stopped by the timestamp tolerance. |
| **Reserve / refund** | Claim the quota before the work; give it back if the work fails (a compensating action). |
| **`Retry-After`** | Response header telling the client how many seconds to wait before trying again. |
| **Row lock** | The database locks a row while updating it, so other updates to that row wait their turn. |
| **RRF** | Reciprocal Rank Fusion: merge ranked lists by adding `1/(k + rank)` from each list. |
| **Sandbox (iframe)** | An attribute listing exactly what an iframe may do (scripts, forms, …). |
| **Savepoint** | A checkpoint inside a transaction; a failure can roll back to it without losing earlier work. |
| **Shadow DOM / shadow root** | A hidden, separate part of a page whose CSS the rest of the page can't reach. |
| **Sliding window log** | Rate limiting by storing every request time and counting the last 60 seconds. Exact but memory-heavy. |
| **Stateless (service)** | Keeps no user data in its own memory between requests, so any copy can serve any request. |
| **Stripe Checkout** | A payment page hosted by Stripe; we never see card numbers. |
| **Test mode (Stripe)** | Stripe with test keys and test cards; no real money moves. |
| **Token bucket** | A rate-limit algorithm: a bucket of tokens refills at a fixed rate, each request spends one. |
| **Unique constraint** | A database rule that two rows can't have the same value(s) in given columns. |
| **UTC** | The world's reference time zone, with no daylight saving. |
| **Webhook** | Another service calling your server when an event happens. |
| **`webhook_events`** | The ledger table of processed Stripe event IDs that makes the webhook idempotent. |
| **`X-RateLimit-Limit` / `-Remaining`** | Headers telling the client its limit and how many requests it has left. |
| **`X-Widget-Origin`** | The header the widget iframe uses to tell our API which website it is embedded on. |
