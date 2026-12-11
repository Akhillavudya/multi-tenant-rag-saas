# Day 4 — Making It Multi-Tenant and Reliable

**Multi-Mind interview prep · study material + voice-session script**

Day 4 of the six-day plan (`interview-prep/00_study_plan.md`). This file stands alone: attach it to a chat in the Claude Windows app, switch on voice mode, and say **"Start Day 4"**.

**Today's CV keywords:** ★ multi-tenant · ★ adversarial cross-org isolation · ★ 194 passing tests · Clerk · ★ Celery + Redis · Postgres / Neon

**Today is your strongest story.** Topic 1 (isolation and the tests) is the part of Multi-Mind that interviewers find most impressive, because it shows you think about **security** and **proof**, not only features. The goal for today: **tell the isolation story in 2 minutes — problem, decision, test, result.**

**Contents**

| Part | What is inside |
|---|---|
| 0 | Instructions for Claude, the voice interviewer (including how code drills work in voice mode) |
| 1 | Your CV entry, today's keywords, and a Day 3 recap |
| 2 | Topic 1: multi-tenancy, isolation and the tests — the filter, the 13 isolation tests, what the whole suite covers, Postgres vs Qdrant |
| 3 | Topic 2: authentication — Clerk and JWT for the dashboard, the public bot key for the widget |
| 4 | Topic 3: Celery, Redis and async — the ingestion worker, retries, the event loop |
| 5 | Interview question bank (warm-up + questions only) |
| 6 | Model answers (read these only after you have answered) |
| 7 | Code drill solutions (the code + how to explain it) |
| 8 | Numbers and honest limits for Day 4 |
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
- Day 1 covered: RAG, multi-tenancy (first look), the two paths, embeddings, bge-small, Qdrant, HNSW, tokens and chunking. Day 2: ingestion, two-stage retrieval and reranking, grounded answers and citations. Day 3: basic RAG from memory, the provider factory, Gemini → Groq fallback, FastAPI, SSE streaming. Part 1.3 summarises Day 3.

## 0.2 Where the facts come from

- For anything about **this project** (file names, numbers, design choices), use **only this file**. If the user asks something the file does not cover, say: *"That's not in today's material, so I won't guess. Check it in the repo later."* Never invent a number, a file name or a feature.
- General knowledge (what a JWT is, how Celery works, what an event loop is) is fine to use.
- If the user's answer has a fact that disagrees with this file, the file is right. Point out the difference.
- **The user's other projects** (for example **MATERIA**, which also uses Celery, Redis, FastAPI and JWT) are **not described in this file**. If a question needs them, ask the user to describe them; do not invent details.

## 0.3 Session plan (about 2 hours 15 minutes)

| Step | Time | What happens |
|---|---|---|
| Warm-up | 5 min | 4 quick questions on Day 3 (Part 5.0). If the user reads out their Day 3 report, ask about its "weak" items first |
| Topic 1 | 50 min | Multi-tenancy, isolation and the tests (Part 2) — CORE, the strongest story |
| Topic 2 | 35 min | Authentication: Clerk + JWT, the public bot key (Part 3) — KNOW |
| Topic 3 | 35 min | Celery, Redis and async (Part 4) — KNOW |
| Rapid fire | 10 min | Short questions on the whole day, ★ keywords first (Part 5.4) |
| Wrap-up | 5 min | Written end-of-session report (section 0.9) |

The user may stop after any topic and say **"continue"** later. Pick up where you stopped.

## 0.4 How to run one topic

**Step 1 — Teach (Topic 1: 18 min · Topics 2 and 3: 12 min).**
- Teach the topic's Part (2, 3 or 4) in **short spoken turns of about 150–200 words**, then pause: *"Clear so far?"* or *"Any question before we go on?"*
- Use simple English and the everyday examples in the file (StepUp, the shoe shop, is the running example again; today a second company, **CityGym**, is the "other tenant").
- **Define every new term the first time you say it** (Part 9 has them all).
- **Never read code aloud symbol by symbol.** Describe what each block *does*.
- Teach every ★ keyword of the topic by name.

**Step 2 — Interview round (Topic 1: 20 min · Topics 2 and 3: 15 min).**
- Ask 3–5 questions from Part 5 for this topic, **one at a time**, then **wait**.
- **The first question always starts from the CV wording** (marked "CV opener" in Part 5).
- Choose the remaining questions so that every ★ keyword of the topic is asked.
- **Topic 1 must include the STAR story** (question 1.8): the user tells the isolation story as Situation, Task, Action, Result in about 2 minutes.

**Step 3 — Code drill (Topic 1: 10 min · Topics 2 and 3: 5 min).** See section 0.8.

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
- **Voice typing / speech mistakes are not English mistakes.** Common ones: "rack" or "rag" = RAG, "quadrant" = Qdrant, "salary" / "celery" = Celery, "readies" / "red is" = Redis, "clark" / "clerk" = Clerk, "J W T" / "jot" = JWT, "jacks" / "J W K S" = JWKS, "post grass" / "postgre" = Postgres, "neon" = Neon, "pay load" = payload, "a sink" / "a sync" = async, "fast API" = FastAPI, "pie test" = pytest, "tenet" / "tenant" = tenant. If a sentence is unclear, ask the user to say it again.
- Keep to the clock. Topic 1 is CORE: never cut its questions. Topics 2 and 3 are KNOW: cut their follow-ups first if time is short.
- Talk like a friendly but real interviewer: short, direct, no long lectures during the interview round.
- **Watch for these four mistakes, and correct them every time:**
  1. **"org_id comes from the request."** It **never** does. For the dashboard it comes from the verified Clerk token, mapped to our own database row. For the widget it comes from the bot key, looked up in the database. The chat request body has **no** `org_id` and **no** `chatbot_id`.
  2. **"194 tests pass."** On this machine today, **175 pass** and one file (`test_stripe_provider.py`) **cannot run** because the `stripe` package is not installed. The user must re-run before the interview and quote what they see (section 2.10). Don't let them claim 194 without that caveat.
  3. **"One collection per customer."** No: **one shared Qdrant collection** for everyone, separated by a **mandatory filter**.
  4. **"Celery runs the chat."** No: Celery runs **ingestion** (and vector cleanup). The chat runs inside the FastAPI request, streaming. Redis has **two** jobs: the Celery queue and the rate limiter.

## 0.7 Commands the user may say

| User says | You do |
|---|---|
| "Start Day 4" | Short welcome (2 sentences), then the 5-minute warm-up (Part 5.0), then Topic 1 |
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
| "end session" | Do the wrap-up (0.9) |

## 0.8 Code drills in voice mode (write, then explain)

Code cannot be spoken well, so each drill has **two halves**:

1. **Write.** Say: *"Write it now, on paper or in your editor. Take about N minutes. When you're done, paste it here or read it out line by line."* Then **stay quiet** until they come back. Do not dictate code.
2. **Explain aloud.** When they share it, first ask them to **explain it aloud, top to bottom, in full sentences**, as if at a whiteboard. Then check it against Part 7: list what is correct, what is missing, and any bug, in that order.

Score both halves together, out of 5, using the checklist in Part 7. If the user pasted code into the chat, you may write corrections as text in the chat; still speak the explanation.

| Topic | Drill | Time to write |
|---|---|---|
| 1 | The tenant filter with two `must` conditions + one isolation test (forged bot ID returns nothing) | 8–10 min |
| 2 | **Spoken drill:** say the JWT verification steps in order (code version optional) | 3 min |
| 3 | A Celery task with retry and exponential backoff (about 8 lines) | 5 min |

**All three solutions were run while this file was written, and they pass** (8 small tests: 3 for the filter, 4 for JWT, 1 for Celery). Section 7 says how.

## 0.9 End-of-session report (write it, do not only say it)

At "end session", or after rapid fire, **write** this report in the chat so the user can copy it into the repo tracker:

- **DAY 4 REPORT** — date
- **Warm-up (Day 3 recap):** __/4 correct
- **Scores:** Topic 1 (isolation & tests) __/5 · Topic 2 (auth) __/5 · Topic 3 (Celery, Redis, async) __/5 · Rapid fire __/__ correct
- **STAR isolation story:** __/5 · time taken: __ (target: about 2 minutes)
- **CV keywords still weak:** …
- **Code drills:** filter + isolation test __/5 · JWT steps __/5 · Celery retry __/5
- **English phrases to practise (5):** …
- **Best answers today** (the user's own words, cleaned up): …
- **Re-ask tomorrow in the warm-up:** …

---

# PART 1 — Your CV entry and today's keywords

## 1.1 The four CV lines for Multi-Mind

Interviewers read these lines and ask about the words in bold.

1. Built a **multi-tenant** RAG SaaS that turns an organization's own documents into a support chatbot in minutes, embeddable on any website with a single script tag and answering only from uploaded sources with page-level citations.
2. Engineered the platform on FastAPI, **Celery + Redis**, **Postgres**, Qdrant, **Clerk** and Next.js, serving token-streaming Groq/Gemini LLMs, bge-small-en-v1.5 embeddings and a bge-reranker cross-encoder behind a swappable provider factory.
3. Two-stage retrieval reranks top-40 candidates to top-6, validated by **194 passing tests** covering **adversarial cross-org isolation**.
4. Enforced per-org metering with 100/2K/10K monthly message caps and token-bucket rate limiting at 20 req/min per key.

Your **skills** section lists **PostgreSQL, Neon, Celery/Redis, FastAPI and JWT**, and your **MATERIA** project also uses Celery. An interviewer may ask you to compare the two projects.

## 1.2 What Day 4 covers from these lines

| ★ | Keyword | Topic today | Also see |
|---|---|---|---|
| ★ | multi-tenant | 1 | Day 1 Topic 1 (first look) |
| ★ | adversarial cross-org isolation | 1 | — |
| ★ | 194 passing tests | 1 | Section 2.10 (the honest number) |
| | Postgres / Neon | 1 | Day 5 (metering lives in Postgres) |
| | Clerk | 2 | — |
| ★ | Celery + Redis | 3 | Day 2 (ingestion steps), Day 5 (Redis rate limiter) |

**Today's goal:** tell the isolation story in 2 minutes (problem, decision, test, result); explain where `org_id` comes from for each kind of caller; explain what happens when the ingestion worker dies.

## 1.3 Day 3 in six sentences (the bridge to today)

1. **Basic RAG** in four steps: chunk (400 / 80) → embed + store → retrieve (40 → rerank → 6, mapping back with `wide[i]`) → grounded prompt with the LLM passed in.
2. **Swappable provider factory:** three contracts (LLM, embedder, reranker) written as Python `Protocol`s; a dict of builder functions; `LLM_PROVIDER=groq` in `.env` swaps the model with no code change.
3. **Gemini is the default, Groq the fallback**: only **before the first token** and only for **retryable** errors.
4. **No LangChain** in this project: hand-written so the tenant filter, prompt and errors stay under control.
5. **FastAPI** (async, Pydantic validation, `Depends`) serves the chat; the body has only `question`, `conversation_id` and `client_message_id` — **no org, no bot**.
6. **SSE** streams `meta` → `token`… → `done` or `error`. **Today: where the org and bot come from (auth), how we prove one customer never sees another's data, and how the slow ingestion runs in the background.**

---

# PART 2 — Topic 1: Multi-tenancy, isolation and the tests (CORE)

## 2.1 The problem, as a story

**StepUp** (a shoe shop) and **CityGym** (a gym chain) both use Multi-Mind. StepUp uploads its returns policy; CityGym uploads its membership contract. Both documents sit in **the same Qdrant collection**, on the same server.

A StepUp visitor asks *"What is the cancellation fee?"*. CityGym's contract has a paragraph about cancellation fees, and it is a **very good match** for that question. If the search is not limited to StepUp's own documents, StepUp's chatbot will happily quote **CityGym's private contract** to a stranger.

That is not a bug report. It is a **data breach**: the one failure that ends a SaaS business. So the whole design answers one question: **how do we make that impossible, and how do we prove it?**

- **Tenant** = one customer organization (StepUp, CityGym).
- **Multi-tenant** (★ CV keyword) = many tenants share one running system and one set of databases, and each sees **only its own data**.

## 2.2 One shared collection, not one per customer (the big decision)

There are two ways to keep tenants apart in a vector database:

| | **One shared collection + filter** (ours) | **One collection per tenant** |
|---|---|---|
| How it separates | Every point carries `org_id` and `chatbot_id`; every search filters on them | Physical separation: each tenant has its own collection |
| Cost per tenant | Almost zero | Each collection has its own HNSW graph and files; paid thousands of times over |
| Signing up a new customer | Just a new row in Postgres | A **schema operation** (creating a collection) at every signup |
| Risk | Isolation is **application logic**: a missing filter is a leak | A bug in the filter can't leak; a bug in choosing the collection still can |
| When it's the right choice | Many small tenants (our case) | Few, very large tenants, or a legal rule that demands physical separation |

**Our choice:** one shared collection, because it is the documented Qdrant pattern for many small tenants and keeps onboarding free. **The cost:** isolation is now **our code's job**. So the code must make a missing filter **impossible to write**, and the tests must **attack** it. That is the rest of this topic.

**Analogy:** a storage warehouse where every customer's boxes sit on the same shelves, separated only by labels. Cheap and dense — and the labels had better be checked **every single time**.

## 2.3 The filter (★ the heart of "multi-tenant")

Every Qdrant **point** (one chunk: its vector plus a **payload**, the extra data stored with it) carries these fields: `org_id`, `chatbot_id`, `document_id`, `source`, `text`, `chunk_index`, `page_start`, `page_end`.

Every search builds this filter, in `core/vectorstore.py`, `_scope_filter`:

- condition 1: `org_id` **must** equal the caller's org
- condition 2: `chatbot_id` **must** equal the caller's bot
- (optional condition 3: `document_id`, when searching inside one document)

**`must` means AND**: every condition has to hold. This one word is what makes the forged-ID attack fail (section 2.6).

**Payload indexes.** When the collection is created, the code creates a **keyword index** on `org_id`, `chatbot_id` and `document_id`. Without an index Qdrant still returns correct results, but it checks the condition by scanning, which gets slow and hurts recall as the number of tenants grows. With an index, the check at each step of the HNSW walk is a fast lookup.

## 2.4 Making a missing filter impossible to write (★ "structural" isolation)

The project's **Hard Rule #3**: *every Qdrant search MUST filter by `org_id` + `chatbot_id`. No unfiltered path.* A rule in a document is easy to forget. So the rule is built **into the function signature**:

```python
async def search(self, *, org_id: str, chatbot_id: str,
                 query_vector: list[float], limit: int,
                 document_id: str | None = None) -> list[SearchHit]:
```

> **Claude: don't read the code aloud.** Say: "org ID and chatbot ID are required, keyword-only arguments, and there is no filter parameter at all."

Four details, and why each matters:

1. **Required, with no default.** You cannot call `search` without both values. A default like `None` would make an unscoped call possible.
2. **Keyword-only** (the `*` in the signature). You must write `org_id=…, chatbot_id=…`. Positional arguments could be **swapped by accident** (bot ID where the org ID goes), which would silently return nothing.
3. **No `filter` parameter and no `**kwargs`.** Callers cannot pass their own filter. The filter is built **inside** the function, from arguments they cannot leave out.
4. **Empty values raise an error** (`_require_scope`). An empty string does **not** bypass the filter: Qdrant would look for points whose `org_id` is literally `""` and find none. That is the dangerous part: the caller sees an **empty list** and thinks "no relevant documents", instead of "my scoping is broken". So the code **raises a `ValueError`** — a stack trace instead of a silent wrong answer.

**Writes and deletes are scoped too**, not only searches:
- `upsert_chunks` requires `org_id` and `chatbot_id` (a chunk written with a blank org could never be found and would sit there forever).
- `delete_document` filters by **org + bot + document**, not by document ID alone. Deleting by ID alone is correct while IDs are unique, and becomes a **cross-tenant delete** the moment an ID is guessed or reused.
- `delete_chatbot` filters by org + bot.

**Why this matters in the interview:** *"I didn't just remember to add the filter. I made the unfiltered call impossible to write, and then I wrote a test that fails if anyone ever changes that."*

## 2.5 Where `org_id` comes from (never from the request)

A filter is only as good as the values in it. If an attacker could choose `org_id`, the filter would protect nothing. So:

| Caller | Credential | How the server finds the org and bot |
|---|---|---|
| **Dashboard user** (the customer's staff) | Clerk login token (**JWT**) | Verify the token → read Clerk's org ID → look up **our** organization row → our own UUID `org_id`. The bot ID in the URL is then checked against that org (below) |
| **Website visitor** (the widget) | Public **bot key** (`X-Bot-Key` header) | Look up the key in Postgres → **one** chatbot and its organization, in one query |

Topic 2 covers both in depth. The rule to say: ***"The tenant scope is resolved on the server from a verified credential. It is never read from the request body."*** The chat request body has **no** `org_id` and **no** `chatbot_id` field, and a test checks the body cannot choose a chatbot (`test_the_body_cannot_choose_a_chatbot`).

**The SQL side does the same.** In Postgres, `owned_chatbot` (in `api/chatbots.py`) is **the only way** the code loads a chatbot from an ID the client sent. Its query has **both** conditions in the `WHERE` clause: `chatbot.id == the ID` **and** `chatbot.org_id == the caller's org`. It is not "load, then check the owner" — the ownership check is inside the query itself.

**404, not 403.** If CityGym asks for StepUp's bot ID, it gets **404 Not Found**, not 403 Forbidden. A 403 would say *"this exists, but it's not yours"* — that tells an attacker the ID is real. A 404 says nothing.

**`org_id` is copied onto every row** (`documents`, `conversations`, `messages`, `usage_records` all have their own `org_id` column), even when a join through `chatbots` could find it. This is called **denormalising**: every query can filter on a column that is physically on the row, so there is no join to forget.

## 2.6 "Adversarial" — what the 13 isolation tests attack (★ CV keyword)

**Adversarial** means the tests **attack** the system the way a dishonest user would, instead of only checking the happy path. The file is `backend/tests/test_isolation.py`. **13 test functions**; pytest runs them as **17 test cases**, because two of them are **parametrized** (run once per input: one with 3 inputs, one with 3).

The project's PLAN calls this test **"sacred"**, and Hard Rule #4 says security tests are **written first**: these were written before the multi-tenant feature, so they failed first and then passed.

**The test data (the clever part).** The fixture puts **the same sentence** — *"The refund window is thirty days from the date of purchase."* — into **three** places: org A bot A1, org A bot A2, and org B bot B1. Same text → **identical vectors**. So if the filter were missing or partial, the other tenant's chunk would score **exactly as high** and come back. Only the filter can separate them. (If each tenant had different text, the test could pass for the wrong reason: vector similarity would do the filter's job.)

**And every search asks for 50 results**, far more than the 3 chunks that exist. A limit of 1 would return one correct chunk and **hide** two leaking ones behind it. *To prove something is absent, ask for everything.*

**The four ways isolation could break, and the tests for each:**

| # | How it could break | Test(s) | What it checks |
|---|---|---|---|
| 1 | **Filter missing** | `test_search_is_scoped_to_org` · `test_each_org_sees_only_its_own_corpus` | Org A gets only its own chunk; and the reverse for B (both directions, in case an org ID was hard-coded) |
| 2 | **Filter partial** (org only, no bot) | `test_search_is_scoped_to_chatbot_within_one_org` | Two bots **in the same org** don't see each other. Without this, a customer's sales bot could quote their own HR handbook |
| 3 | **Forged values** | `test_forged_chatbot_id_from_another_org_returns_nothing` · `test_forged_org_id_without_matching_bot_returns_nothing` | Org A + Org B's **real** bot ID → **empty**. B's chunks fail the org condition, A's fail the bot condition: AND gives the **empty intersection** |
| 4 | **Empty scope** | `test_empty_scope_raises_rather_than_searching` (3 cases: empty org, empty bot, both) · `test_empty_scope_raises_on_upsert` | An empty value **raises**; it never searches or writes |

**Plus three more groups:**

| Group | Test(s) | Why |
|---|---|---|
| **Deletes** | `test_delete_is_scoped_to_owner` · `test_delete_removes_only_the_owners_own_document` | Org B naming Org A's document ID deletes nothing. A cross-tenant delete is even worse than a read leak, because the lost data can't be recovered. The second test proves delete still **works** for the owner (otherwise a broken delete would pass the first test) |
| **The layer above** | `test_retrieve_passes_scope_through_to_the_store` · `test_retrieve_returns_empty_for_a_foreign_chatbot` | The full `retrieve()` pipeline (what chat calls) is scoped too. A forged bot gives an **empty list, not an error**: then generation returns "I don't have that information", and the attacker can't tell whether the bot ID even exists (no **existence oracle**) |
| **Structural** (on the **code**, not its output) | `test_scope_arguments_are_required_and_keyword_only` (3 cases: `search`, `upsert_chunks`, `delete_document`) · `test_every_qdrant_query_passes_a_filter` | The first uses Python's `inspect` to check `org_id` and `chatbot_id` are keyword-only **with no default**. The second **reads the source file** and checks every `query_points(` call passes `query_filter=`. They fail **the moment someone adds a default or a second unfiltered search**, before any leaking call is even written |

**Why structural tests?** A behaviour test only catches a leak once someone has written the leaking call. The real danger is a **second** search function added later — a debug endpoint, an admin count — with its own passing tests. Nothing else would notice it. The source scan does.

**Proving the tests can fail (mutation testing).** A test you've never seen fail proves nothing. `LEARNING.md` records that **deleting one condition** from `_scope_filter` by hand and re-running made **9 of the 17** isolation cases fail. That is a small **mutation test**: break the code on purpose and check the tests notice. *(Recorded in `LEARNING.md`; not re-run for this file.)*

## 2.7 Real Qdrant, no Docker, no model (how the isolation tests run)

- **A real in-memory Qdrant, not a mock.** `VectorStore(location=":memory:")` runs Qdrant's own implementation inside the Python process. The **filter code under test is the production code path**. A **mock** (a fake object that just returns what you tell it) would only test your own assumptions about Qdrant.
- **No Docker**, so the test can never be "skipped because a container didn't start". A security test is only valuable if it runs on **every** change.
- **A stub embedder** (`StubEmbedder`, 16 numbers per vector, made from the characters of the text) instead of bge-small. The question is "does the filter hold?", which has nothing to do with vector quality; loading real weights would add about 130 MB and seconds.
- **A passthrough reranker** that keeps the order: isolation is decided **before** reranking.
- **A fresh store per test** (function-scoped fixture), because the delete tests remove points. *"An isolation suite that is not itself isolated is not evidence of anything."*

## 2.8 The whole test suite (★ "194 passing tests")

The CV says **194 passing tests**. Here is what the suite covers, by file (numbers are **test cases as pytest counts them**, on this machine today):

| File | Cases | What it protects |
|---|---|---|
| `test_isolation.py` | **17** | Cross-tenant isolation in Qdrant (this topic) |
| `test_chat.py` | 36 | The chat endpoint: SSE frames, history, auth, the body can't choose a bot, plan cap (100th passes, 101st refused), idempotent replay, refund on failure, rate limit before metering, the playground can't chat with another org's bot |
| `test_billing.py` | 39 | Stripe webhook: unsigned / forged / tampered payloads change nothing, the same event twice applies once, the body can't choose the plan (Day 5) |
| `test_widget.py` | 29 | Widget config and the domain allowlist (Day 5) |
| `test_limits.py` | 23 | Monthly metering: exact cap, refund, per-org, per-month, upgrade raises the cap at once, the count is done by the database (Day 5) |
| `test_bot_key.py` | 17 | Bot key resolution: two orgs' keys resolve to their own tenant, a key prefix alone doesn't match, a revoked key stops at once, resolution takes **only** the key (Topic 2) |
| `test_rate_limit.py` | 9 | Token bucket, including "a Redis outage degrades instead of refusing" (Day 5) |
| `test_health.py` | 5 | `/health` endpoint |
| `test_stripe_provider.py` | (cannot run here) | The Stripe adapter. Needs the `stripe` package, which is listed in `pyproject.toml` but **not installed** in this `.venv` |
| **Total today** | **175 pass** | + one file that can't be collected |

**Notice the pattern:** isolation appears **outside** `test_isolation.py` too — in chat (body can't choose a bot, forged conversation ID, playground can't reach another org's bot), in bot keys (two orgs' keys) and in limits (usage per org). Cross-org isolation is tested **at every layer**, not just once.

**Unit or integration?** Both:
- **Unit tests** (one function alone): the chunker-style checks, `resolve_bot_key`, the metering functions, the widget settings parser, the token bucket with a fake clock.
- **Integration tests** (several real parts together): `test_chat.py` sends real HTTP requests through FastAPI's **`TestClient`** (an in-process HTTP client: no server, no network) into the real router, real auth dependency, real SQL and real SSE encoding — with fake AI providers.
- **What makes them fast and server-free:** Postgres is replaced by **SQLite in memory** (in `conftest.py`, with `StaticPool` so every connection sees the same database); Qdrant runs in memory; the AI providers are fakes; the rate-limit tests point at a Redis port where nothing listens, so they test the **fallback** path. **The whole suite ran here in about 13 seconds, with no Docker.**
- **The honest trade-off:** SQLite is not Postgres, and the test tables are built with `create_all`, **not** with Alembic migrations, so the tests cannot catch a migration that drifted from the models. `alembic check` is the tool for that.

**Written first, where it counts.** Hard Rule #4: security-critical code (isolation, plan limits, auth, Stripe webhooks) gets its tests **first**. `test_rate_limit.py` was deliberately written **after** its code: a rate limiter's failure is "some abuse got through", a different severity from a breach or a billing error.

## 2.9 What is in Postgres and what is in Qdrant (Postgres keyword)

| | **Postgres** (the system of record) | **Qdrant** (the search index) |
|---|---|---|
| Holds | `organizations` (plan), `users` (role), `chatbots` (settings, **public key**, embedding model, **dimension**), `documents` (status, content hash, chunk count, error), `conversations`, `messages` (answer, citations, timings), `usage_records` (messages per org per month), `subscriptions`, `webhook_events` | One point per chunk: the **vector** + payload (`org_id`, `chatbot_id`, `document_id`, source file, page numbers, chunk text) |
| Good at | Relations, transactions, constraints (unique, check, foreign keys), exact counting | Finding the nearest vectors fast, with a filter |
| If it's lost | The business is lost | It can be **rebuilt** by re-ingesting the files |

**Why two databases?** Each does one job well. The alternative is **pgvector** (vectors inside Postgres): one database, but Day 1 explained why Qdrant fits better here (fast filtered search, payload indexes, built for this). The cost of two: they can **disagree** — e.g., a document row deleted but its vectors not yet purged. The design handles that direction safely: every search filters on an org/bot pair, so orphan vectors **can't be reached**; a Celery task purges them (Topic 3).

**Constraints that protect data**, a few to name: one chatbot name per org (`uq_chatbot_org_name`); one copy of the same file per bot (`uq_document_bot_content`, by content hash — a re-upload returns the existing row, so vectors are never doubled); one usage row per org per month (`uq_usage_org_period`); `ON DELETE CASCADE` from organizations, so deleting an org removes its rows.

**Neon** (skills keyword): a **hosted Postgres** with a free tier and a plain connection string. In development, Postgres runs in Docker (`postgres:16-alpine`); `.env.example` says *"swap for Neon URL in production"*. **Honest:** the project is **not deployed yet** (Phase 7), so Neon is the planned production database, not a running one. Say it that way.

**Migrations:** every schema change goes through **Alembic** (Hard Rule #5) — versioned scripts, not hand-written `ALTER TABLE`.

## 2.10 The honest "194" answer (say this before the interviewer opens GitHub)

- The CV says **194**. Today, on this machine: **175 pass**, and `test_stripe_provider.py` **can't be collected** because `stripe` isn't installed in the virtual environment (it *is* listed in `pyproject.toml`).
- **Before the interview:** install the project's dependencies, run `pytest`, and **quote the number you see**. If it isn't 194, change the CV.
- **If asked now:** *"194 when the full suite runs. On my current machine 175 pass and the Stripe adapter tests need one missing package. The number I care about is the 17 isolation cases."*

## 2.11 The 2-minute STAR story (★ "what was the hardest design decision?")

**STAR** = **S**ituation, **T**ask, **A**ction, **R**esult: a standard way to tell a work story in an interview. Practise this aloud until it takes about 2 minutes.

- **Situation:** "Multi-Mind stores every customer's document chunks in one shared Qdrant collection, because one collection per customer would mean thousands of HNSW indexes and a schema operation at every signup."
- **Task:** "That made isolation my code's responsibility. One missing filter and customer A's chatbot could quote customer B's private documents — a data breach. I had to make that impossible and prove it."
- **Action:** "Three things. First, I made the filter structural: the search function takes org ID and chatbot ID as required, keyword-only arguments, builds an AND filter from them inside, has no filter parameter, and raises on empty values. Second, the org ID never comes from the request: it's resolved on the server from a verified Clerk token or from the bot key. Third, I wrote adversarial tests first: the same sentence stored in three tenants so only the filter can separate them; forged bot IDs from another org; empty scope; cross-org deletes; and two structural tests that inspect the code, so adding a default or a second unfiltered search fails the build."
- **Result:** "17 isolation test cases against a real in-memory Qdrant, no Docker, running on every change. When I removed one filter condition on purpose, 9 of them failed, so I know they actually catch the bug. Isolation is also tested in the chat, bot-key and metering tests."

## 2.12 Gotchas for Topic 1

1. **A default value on `org_id`** (`None` or `""`) → an unscoped call becomes writable. The structural test catches it.
2. **An empty string treated as "no filter"** → it isn't; it silently matches nothing. Raise instead.
3. **Filtering on org only** → bots in the same org leak to each other.
4. **`org_id` read from the request body** → the filter protects nothing.
5. **Delete by document ID alone** → one guessed ID away from a cross-tenant delete.
6. **No payload index** → correct answers, but slow and worse recall as tenants grow.
7. **Distinct test data per tenant** → the test passes even with no filter (similarity does the work).
8. **`limit=1` in an isolation test** → hides leaks behind the first result.
9. **403 for another org's resource** → confirms the ID exists. Use 404.
10. **Testing isolation with a mock Qdrant** → you only test your own assumptions.

---

# PART 3 — Topic 2: Authentication (KNOW)

## 3.1 The problem, as a story

Two very different people talk to Multi-Mind:

1. **Priya, StepUp's manager**, logs into the **dashboard** to upload documents and see conversations. She is a known person with an account.
2. **A visitor on stepup.com** opens the chat bubble. Anonymous. No account, no login.

They need **two different credentials**, and both must lead the server to the right `org_id` **without trusting anything the browser says about it**.

First, two words that are often mixed up:
- **Authentication** = *who are you?* (prove identity: a valid token, a valid key)
- **Authorization** = *what may you do?* (permission: is this your bot? are you the owner?)

## 3.2 Clerk (CV keyword)

**Clerk** is a hosted login service. It handles sign-up, login, password storage, password reset, multi-factor authentication and **organizations** (a company with members and roles). After login, the browser holds a short-lived **session token** that Clerk signs. Our backend only **verifies** that token.

**Why Clerk and not our own login?**
- Password storage, reset emails, MFA and breach handling are hard to get right and are not our product.
- Clerk has **organizations** built in, which matches "one tenant = one org".
- **Cost:** a dependency on a vendor, and a mapping step (Clerk's org ID → our own org row).

## 3.3 JWT in plain English

A **JWT** (JSON Web Token) is a string in three parts separated by dots: **`header.payload.signature`**.

- **Header:** which algorithm signed it (`alg`, here **RS256**) and which key (`kid`, "key ID").
- **Payload:** the **claims** (facts the token states): `sub` (the user), `org_id` (the org), `iss` (who issued it), `iat` (issued at), `exp` (expires at), `nbf` (not valid before).
- **Signature:** made with Clerk's **private** key over the header and payload.

**Important:** a JWT is **encoded, not encrypted**. Anyone can read the payload. What they **can't** do is change it: one changed character and the signature no longer matches.

**RS256** = an RSA signature over a SHA-256 hash. It is **asymmetric**: Clerk signs with a **private** key; we verify with the **public** key. So even if our server were hacked, the attacker **couldn't create** tokens. (The other common choice, **HS256**, uses one shared secret for signing and verifying — anyone who can verify can also forge. Wrong across a company boundary.)

**JWKS** (JSON Web Key Set) = a public URL where Clerk publishes its public keys, each with a `kid`.

**Analogy:** a tamper-evident festival wristband. Anyone can read the name on it; nobody can change it without the hologram breaking.

## 3.4 How `security/clerk.py` verifies a token (★ the drill: say the steps in order)

1. **Read the header** `Authorization: Bearer <token>`. Missing or wrong format → **401**.
2. **Find the signing key:** read the `kid` from the token's header and get that public key from Clerk's **JWKS** URL. The keys are **cached** (refreshed at least every **3,600 seconds**). A new, unknown `kid` triggers a refetch, which is how **key rotation** works without downtime. The cache **expiry** exists for the opposite case: a **revoked** key is still "known", so without a time limit it would be trusted for the life of the process.
3. **Verify the signature with `algorithms=["RS256"]` passed explicitly.** This single argument blocks the classic **algorithm confusion attack**: an attacker changes the header to `alg: none` (no signature) or to `HS256` and signs with the RSA **public** key (which is public!). A library that reads the algorithm **from the token** would accept both. *Never let the token choose how it is verified.*
4. **Check the claims:** `exp` (not expired), `iat` / `nbf`, with a **30-second leeway** for small clock differences between Clerk's servers and ours; `exp`, `iat` and `sub` are **required**; **`iss`** (issuer) is checked when configured. The issuer check matters: anyone can create their own free Clerk instance, and its tokens are validly signed by **its** keys. **`aud`** (audience) is **not** checked, because Clerk doesn't put one in standard session tokens.
5. **Read the org ID** from the claims. Clerk has two formats (a flat `org_id`, or a nested `o.id`); both are handled. No active org → **403** (the user must create or choose an org).
6. **Map it to our own database row:** look up the `Organization` whose `clerk_org_id` matches. Not found → **403**. **This is why a valid token is not enough:** if we delete an org on our side, every token for it stops working **immediately**, even though Clerk still issues valid tokens.
7. **Return a `Principal`**: a frozen (read-only) object with **our** UUID `org_id`, the user and the **role**. The role stored in **our** database wins over the token's role; an unknown role string becomes the **least** privilege (member), never owner.

**Every token failure returns the same message** ("invalid or expired session token"). Saying "expired" vs "bad signature" vs "wrong issuer" would tell an attacker which part of the forgery to fix. The detail goes to **our logs** only.

**Status codes:**

| Case | Code | Why |
|---|---|---|
| Missing, bad, expired token | **401** + `WWW-Authenticate: Bearer` | Tells the browser to refresh the session |
| Valid token, but no org or unknown org | **403** | The person **is** authenticated; a new token won't help. A 401 would cause an endless refresh loop |
| Member tries an owner-only action (e.g. delete a document) | **403** | `require_owner` |
| `CLERK_JWKS_URL` not set | **500** | Our misconfiguration must never look like a rejected user |

## 3.5 A dependency on the router, not middleware

**Middleware** runs on **every** request (including `/health`, `/docs`, and the Stripe webhook, which authenticates with a Stripe signature instead). Using middleware for auth would need a list of **exempt paths**, and path-exemption lists are a well-known source of auth bypasses.

So auth is a **FastAPI dependency** (`require_org`) attached to the **whole router**: `APIRouter(dependencies=[Depends(require_org)])`. Every router for the dashboard (chatbots, documents, conversations, billing, playground chat) has it. **The honest cost:** with middleware, a forgotten route stays protected; with dependencies, a forgotten route is **public**. Attaching at router level means what you can forget is a whole router, not one endpoint.

## 3.6 The public bot key (the widget's credential)

The widget's credential is a **bot key**: `pk_` + 32 random bytes from Python's **`secrets`** module (a **CSPRNG**: a random generator safe for security). Never `random`, which is predictable after a few outputs.

**It is public by design.** It sits inside a `<script>` tag on the customer's website; anyone can "view source" and copy it. Pretending it is secret would be a lie, so the design **limits what it can do** instead:

| Protection | What it means |
|---|---|
| **Narrow power** | It can only **chat with one bot**. It can't list documents, read conversations, change settings or reach another tenant. The dashboard uses a different credential entirely |
| **Per-key rate limit** | 20 messages per minute, burst 10 (Day 5) |
| **Monthly plan cap** | The org's 100 / 2,000 / 10,000 messages (Day 5) — the budget is protected in Postgres |
| **Rotation = revocation** | The key is read from Postgres on **every** request, no cache, so a rotated key stops working on the **next** message |
| **Disable** | A disabled bot → **403** |
| **Domain allowlist** (optional) | The owner can list allowed websites; a copied key pasted into another website is refused **from a browser** (Day 5) |

**How `security/bot_key.py` resolves it:** one SQL query **joins** the chatbot and its organization by the key, with **exact equality** (never a prefix or `LIKE` match). The function **takes only the key** — no org or bot parameter, because a scope argument would be a scope the caller could supply. A test checks that signature (`test_resolution_takes_only_the_key`).

**The key is never logged.** Logs and Redis use a **fingerprint**: the first 16 hex characters of its SHA-256 hash. Plain SHA-256 is enough (not a slow password hash), because the key is 256 random bits — nobody can guess it from the hash.

**Why a separate header, `X-Bot-Key`, and not `Authorization: Bearer`?** If both credentials shared one header, the server would have to **guess** which kind it's holding. "Guess the credential type" is a classic source of auth bugs. Each route accepts **exactly one** kind (`test_a_session_token_is_not_a_bot_key`).

## 3.7 Gotchas for Topic 2

1. **Letting the token choose the algorithm** → `alg: none` / HS256 forgery.
2. **Skipping the issuer check** → tokens from a stranger's Clerk instance.
3. **Trusting the token's org ID without a database lookup** → deleted orgs keep working.
4. **No clock leeway** → random "token not yet valid" failures.
5. **Detailed error messages** → help the attacker fix the forgery.
6. **401 when it should be 403** → endless token refresh loop.
7. **Auth in middleware with exempt paths** → one wrong prefix is a bypass.
8. **Treating the public bot key as a secret** → false security; limit its power instead.
9. **Generating keys with `random`** → predictable keys.
10. **Logging the raw key** → a working credential in your log files.

---

# PART 4 — Topic 3: Celery, Redis and async (KNOW)

## 4.1 The problem, as a story

Priya uploads StepUp's 300-page product catalogue. Extracting, chunking and embedding it takes **minutes**. If the upload request waited for all that:

- her browser would show a spinner for minutes and probably **time out**;
- the API process would be busy with heavy CPU work, **slowing every visitor's chat**;
- if the API restarted in the middle, the work would be **lost**.

The fix: the upload request only **records** "this needs work" and returns at once. A separate **worker** does the heavy work in the background. That is **Celery + Redis** (★ CV keyword).

**Analogy:** a restaurant's kitchen ticket rail. The waiter takes your order and leaves in seconds; the cooking runs on its own clock, and the ticket survives the waiter going on a break.

## 4.2 The four words: broker, worker, task, message

| Word | Meaning | Here |
|---|---|---|
| **Task** | A Python function registered with Celery that can run in another process | `ingest_document`, `purge_document_vectors`, `purge_chatbot_vectors`, `requeue_stuck_documents` |
| **Message** | A small note: task name + arguments | `ingest_document` + a **document ID** (nothing else) |
| **Broker** | Where messages wait: the **queue** | **Redis** |
| **Worker** | A separate process that takes messages from the queue and runs the tasks | `celery -A app.workers.celery_app worker` (with `--pool=solo` on Windows, which has no `fork()`) |

## 4.3 One upload, step by step

| # | Where | What happens |
|---|---|---|
| 1 | API (`api/documents.py`) | Check the plan's document limit (429 if full), the file type (allowed suffixes only) and the size (max **25 MB**) |
| 2 | API | Save the file to disk under `org_id/chatbot_id/document_id.suffix` (server-made IDs only, never the user's filename) and compute its **content hash**. Same bytes already uploaded to this bot → return the existing row (no duplicate vectors) |
| 3 | API | Insert the document row with status **PENDING** and **commit** |
| 4 | API | **Then** publish the message: `ingest_document.delay(document_id=...)`. Return **201** at once |
| 5 | Worker | Load the row from Postgres. Gone → stop quietly. Already READY → stop (a duplicate delivery). Else set **PROCESSING** |
| 6 | Worker | Run the Day 2 pipeline: extract → chunk → embed → upsert (with the tenant scope) |
| 7 | Worker | Success → **READY** (with chunk and page counts); a DRAFT bot becomes READY. Failure → **FAILED** with a readable reason, or a **retry** |
| 8 | Dashboard | Shows the status. "In minutes" (CV line 1) = this whole flow |

**Why commit first, then publish (step 3 before 4)?** A worker can be fast enough to pick up the message **before** the transaction is visible. It would then look for a row that doesn't exist yet and fail. Commit first, publish second: the worst case becomes a document stuck in PENDING, which is **visible and can be re-queued**, instead of a mysterious failure.

**Why send only an ID?**
1. A message is a **snapshot**; the row may have changed by the time the worker runs. Re-read the truth from Postgres.
2. The queue isn't private: file contents or tenant data would end up in Redis, logs and monitoring tools.
3. Redis keeps messages **in memory**; big messages would fill it.

**JSON, not pickle.** Celery is configured to accept only JSON messages. **Pickle** (Python's object format) can **run code** when it is loaded, so anyone who could write to Redis could run code on the worker.

## 4.4 Document status: PENDING → PROCESSING → READY / FAILED

- **PENDING** = the row exists and the queue was told. **PROCESSING** = a worker actually picked it up. Keeping them separate shows the most common production problem: **a queue with no worker running** (documents stay PENDING forever).
- **Every exit path writes a final status.** A task that crashes without one leaves a document "spinning" in the dashboard forever — the most common way background ingestion goes wrong.
- During a retry wait, the row goes back to **PENDING** (no worker has it right now), so an operator can tell a **queued** document from a **stuck** one.

## 4.5 Which failures retry, and which fail at once

| Failure | Example | What happens | Why |
|---|---|---|---|
| Provider error, `retryable` = true | 429 rate limit, timeout, 5xx (Day 3's error family) | **Retry** | Temporary |
| `VectorStoreError` | Qdrant restarting | **Retry** | Temporary |
| `ExtractionError` | Scanned PDF (no text), encrypted, empty, corrupt | **FAILED now**, with a message the user can act on | Retrying gives the same failure forever |
| Provider error, not retryable | Wrong API key, invalid request | **FAILED now** | Our bug; retrying hides it |
| File missing on disk / bot deleted | — | **FAILED now** | No retry will bring it back |
| Soft time limit (25 min) | A huge document | **FAILED now** | If it can't finish in 25 minutes, it won't in 25 more |

**Retry settings:** at most **3 retries**. **Exponential backoff**: wait **10 s, 20 s, 40 s** (doubling), each with **±25% jitter** (a little randomness). **Why jitter:** if Qdrant goes down and 50 documents fail together, without jitter all 50 retry at **the same second** and knock the recovering service over again. This is called the **thundering herd**. After 3 retries → FAILED with "failed after 3 attempts".

## 4.6 What if the worker dies in the middle? (★ the classic follow-up)

- **`task_acks_late=True`**: the worker tells Redis "done" (**acknowledges** the message) only **after** the task finishes, not when it receives it. If the worker is killed halfway, the message was never acknowledged, so it **returns to the queue** and runs again.
- **That is only safe because ingestion is idempotent** (Day 2): point IDs are **UUIDv5** from (org, bot, document, chunk number), so the re-run **overwrites** its own half-finished work instead of adding duplicates. *Late acknowledgement + idempotent task* is the safe pair.
- **The gap `acks_late` doesn't cover:** the machine loses power, or a message expires. The row stays PROCESSING with nobody working on it. `requeue_stuck_documents` finds documents PROCESSING for more than **45 minutes** and re-queues them. **Honest:** it is **not scheduled automatically yet** (Celery Beat comes with deployment, Phase 7); today it is run by hand.

**Other worker settings worth one sentence each:**
- `worker_prefetch_multiplier=1`: a worker takes **one** task at a time. The embedder is CPU-heavy; taking several at once multiplies memory, not speed.
- **Soft limit 25 min, hard limit 30 min.** The soft limit raises an error **inside** the task so it can mark the document FAILED; the hard limit kills the process if that doesn't work.
- The worker **closes its database session** in a `finally` block. It is a long-lived process; one leaked connection per task empties the connection pool hours later, under load, and looks like a database problem.
- Each task runs the async pipeline with **`asyncio.run`** (one event loop per task), because Celery tasks are normal functions and Qdrant's client is async.

**Cleanup tasks.** Deleting a document or a bot deletes the Postgres rows first, then queues `purge_document_vectors` / `purge_chatbot_vectors`. These deletes are **still scoped by org + bot**, and they retry if Qdrant is down.

## 4.7 Redis has two jobs

1. **The Celery broker** (the queue) and result store (results expire after **1 hour**).
2. **The rate limiter** (Day 5): a token bucket per widget key, computed inside Redis with a **Lua script** so the read-refill-spend-write happens **atomically** (as one step that can't be interrupted). Its keys start with `rl:` so they can't collide with Celery's queue names.

**If Redis is down:** new uploads can't be queued. The rate limiter **fails open**: it falls back to a per-process bucket and logs a warning, instead of refusing all chats. That's acceptable because the **money** (the monthly cap) is protected in **Postgres**, not Redis.

## 4.8 Why Celery and not the alternatives

| Alternative | Why not here |
|---|---|
| **Do it in the request** | Minutes of waiting, timeouts, and the API slows down for everyone |
| **FastAPI `BackgroundTasks`** | Runs **inside the API process**: a restart loses the work, and CPU-heavy embedding competes with chat requests. Fine for sending an email |
| **A database job table + polling** | No extra service, but you rebuild retries, backoff, timeouts and scheduling yourself |
| **RQ** (a simpler Python queue) | Simpler, but no `acks_late` and weaker scheduling |
| **RabbitMQ as broker** | Stronger delivery guarantees; the upgrade path if lost tasks ever become a real problem. Redis was already in the stack |

**If asked about MATERIA's Celery:** the details of MATERIA are not in this file. Prepare one sentence for each project in your own words (what the task was, what the broker was, what was different).

## 4.9 async/await, the event loop, and blocking work

**The idea.** A chat request spends most of its time **waiting**: on Qdrant, on the LLM's tokens. `async def` makes a function that can **pause** at each `await` and let the **event loop** (Python's scheduler for async code) run **another** request meanwhile. **One thread, many requests in flight.**

**Analogy:** a waiter who takes your order and serves four other tables while the kitchen cooks. A **blocking** call is a waiter who stands frozen at one table — every other table starves.

**The trap:** async is **cooperative**. A function that never awaits never gives the loop a turn. So **heavy CPU work or a blocking library call inside `async def` freezes every request in the process.** The project's fixes:

| Blocking thing | Fix in the project |
|---|---|
| bge `encode()` and the reranker's scoring (CPU-heavy) | `asyncio.to_thread(...)` in the bge provider files: run it on a worker thread. It really runs in parallel because torch releases the **GIL** inside its C code |
| SQLAlchemy sessions (blocking database calls) in the async chat endpoint | `run_in_threadpool(...)` for every database call in `api/chat.py` |
| Ingestion of a whole document | Not in the API at all: **Celery** |

**Threads vs processes vs async (likely question):**

| | Good for | Here |
|---|---|---|
| **async** | Many requests that mostly **wait** on the network | FastAPI chat, Qdrant and LLM calls |
| **Threads** | Blocking libraries; C code that releases the GIL | `to_thread` for the models, `run_in_threadpool` for the database |
| **Processes** | Heavy, long CPU work, separate from the web server | The Celery worker |

**GIL** (Global Interpreter Lock) = a lock in standard Python that lets only one thread run **Python** code at a time. Pure-Python CPU work doesn't get faster with threads; C libraries like torch and numpy release the GIL while they compute, so threads help there.

## 4.10 Gotchas for Topic 3

1. **Publishing before commit** → the worker can't find the row.
2. **Sending the whole object in the message** → stale data, data in Redis, memory bloat.
3. **Pickle serializer** → remote code execution if Redis is writable.
4. **`acks_late` without idempotency** → duplicate chunks on every redelivery.
5. **Retrying everything** → a scanned PDF retries forever; the user waits for an honest error.
6. **Backoff without jitter** → thundering herd.
7. **An exit path with no final status** → a document spinning forever.
8. **Not closing the session in the worker** → connection pool runs out hours later.
9. **`time.sleep` or `model.encode` directly in `async def`** → the whole API freezes.
10. **"Received unregistered task"** → the task module isn't in Celery's `include` list; it looks like a broker problem but isn't.

---

# PART 5 — Interview question bank (questions only)

> **Claude:** ask from here. The first question of each topic is the **CV opener**. Choose the others so that every ★ keyword is covered. "Follow-ups" are suggestions; base the real follow-up on what the user actually said. Model answers are in Part 6, with the same numbers.

## 5.0 Warm-up — Day 3 recap (5 minutes, before Topic 1)

Ask all four, one at a time. Short feedback only (score, one fix, move on). Answers in Part 6.0.

| # | Question |
|---|---|
| W1 | "Which line in `.env` switches the LLM to Groq, and does any business code change?" |
| W2 | "When does your system fall back from Gemini to Groq, and when does it not?" |
| W3 | "Why SSE and not WebSockets?" |
| W4 | "In the whiteboard RAG, why `chunks[wide[i]]` and not `chunks[i]`?" |

## 5.1 Topic 1 — Multi-tenancy, isolation and the tests

| # | Question | ★ Keyword | Likely follow-ups |
|---|---|---|---|
| **1.1** | **CV opener:** "Your CV says *adversarial cross-org isolation*. What does adversarial mean here?" | adversarial cross-org isolation | "Give me one attack your tests try." · "Why the same sentence in every tenant?" |
| **1.2** | **CV opener:** "Your CV says *multi-tenant*. How do you make sure customer A never sees customer B's data?" | multi-tenant | "Where does `org_id` come from?" · "What if someone forgets the filter?" |
| 1.3 | "One Qdrant collection for everyone, or one per tenant? Why?" | multi-tenant | "When would you switch?" · "What does the payload index do?" |
| **1.4** | **CV opener:** "Your CV says *194 passing tests*. What do they cover? Unit or integration?" | 194 passing tests | "How do they run without a server?" · "What can't they catch?" |
| 1.5 | "How do you know your isolation tests actually work — that they'd catch a real bug?" | adversarial cross-org isolation | "What is mutation testing?" |
| 1.6 | "What happens if the code calls search with an empty `org_id`?" | multi-tenant | "Why not just return an empty list?" |
| 1.7 | "What is in Postgres and what is in Qdrant? Why two databases?" | Postgres | "What if they disagree?" · "Why not pgvector?" · "Why Neon?" |
| **1.8** | "What was the hardest design decision in this project?" (**STAR story**, about 2 minutes) | all of the above | "What would you do differently?" |
| 1.9 | "CityGym asks for StepUp's bot by ID in the dashboard. What do they get, and why that status code?" | multi-tenant | "Why copy `org_id` onto every table?" |
| 1.10 | "Why do you have tests that read the source code instead of running it?" | adversarial cross-org isolation | "Isn't that brittle?" |

## 5.2 Topic 2 — Authentication

| # | Question | ★ Keyword | Likely follow-ups |
|---|---|---|---|
| **2.1** | **CV opener:** "Your CV lists *Clerk*. Why Clerk, and not build login yourself?" | Clerk | "What do you lose by using it?" |
| 2.2 | "Walk me through how your backend verifies a JWT." | Clerk / JWT | "What is the `alg: none` attack?" · "Why check the issuer?" |
| 2.3 | "Authentication vs authorization: give an example of each from your project." | — | "Where do you check the owner role?" |
| 2.4 | "Your widget key is public — anyone can view source and copy it. Is that a security problem?" | — | "How do you revoke a key?" · "Why not a secret key?" |
| 2.5 | "The token is valid. Why do you still look the org up in your own database?" | Clerk | "What happens when an org is deleted?" |
| 2.6 | "When do you return 401, when 403, and when 500?" | — | "Why does it matter for the client?" |
| 2.7 | "Why is auth a router dependency and not middleware?" | — | "What's the risk of your choice?" |

## 5.3 Topic 3 — Celery, Redis and async

| # | Question | ★ Keyword | Likely follow-ups |
|---|---|---|---|
| **3.1** | **CV opener:** "Your CV says *Celery + Redis*. Why a queue? Why not just process the upload in the request?" | Celery + Redis | "Why not FastAPI BackgroundTasks?" |
| **3.2** | "The worker dies in the middle of a document. What happens?" | Celery + Redis | "What does `acks_late` require?" · "What if the machine loses power?" |
| 3.3 | "Which failures do you retry, and which not? How long do you wait?" | Celery + Redis | "What is jitter for?" |
| 3.4 | "What does Redis do in your system?" | Celery + Redis | "What happens if Redis goes down?" |
| 3.5 | "async vs threads vs processes: which do you use where?" | — | "What happens if you call `time.sleep(5)` in an async endpoint?" · "What is the GIL?" |
| 3.6 | "Why do you commit the document row before publishing the task, and why send only the ID?" | Celery + Redis | "Why JSON and not pickle?" |
| 3.7 | "You used Celery in MATERIA too. What was different?" | Celery + Redis | (The user's own answer; not in this file.) |

## 5.4 Rapid fire (10 minutes, short answers, ★ first)

1. One collection or one per tenant in Qdrant?
2. The two fields every search filters on?
3. What does `must` mean in a Qdrant filter?
4. Why are `org_id` and `chatbot_id` keyword-only with no default?
5. Empty `org_id` in a search: what happens?
6. How many isolation test functions, and how many test cases?
7. Why is the same sentence stored in every tenant in the isolation tests?
8. Real Qdrant or a mock in the isolation tests?
9. How many tests pass on this machine today, and why not all?
10. Status code when one org asks for another org's bot? Why?
11. Which algorithm do you accept for Clerk tokens?
12. Which JWT claims are checked?
13. Why look the org up in your own database after verifying the token?
14. Bot key format and how it's generated?
15. Header name for the bot key, and why not `Authorization`?
16. The four document statuses?
17. What does `acks_late` do, and what makes it safe?
18. Max retries and the backoff times?
19. Redis's two jobs?
20. Which function stops bge's `encode` from freezing the event loop?

---

# PART 6 — Model answers

> **Read these only after you have answered.** They are written to be **spoken**: first person, plain English, about 30–60 seconds each. Don't memorise word for word; remember the **order of ideas**.

## 6.0 Warm-up answers (Day 3 recap)

**W1 —** "`LLM_PROVIDER=groq`. Restart, and every chat uses Groq. No business code changes, because the code depends only on the LLM contract and asks the factory for 'an LLM'. A typo fails at start-up, because the setting is a Literal of the allowed names."

**W2 —** "Gemini is the default and Groq the fallback. It falls back only if Gemini fails before the first token, and only if the error is retryable, like a 429, a timeout or a 5xx. After the first token it doesn't, because I'd splice two answers. A wrong key or an invalid request doesn't fall back either, because that's my bug."

**W3 —** "My traffic is one-way: one question in, a stream of tokens out. SSE does exactly that over a normal HTTP response, works through proxies, and is easy to test with curl. WebSockets are two-way and add a handshake and reconnection logic I don't need."

**W4 —** "`best` holds positions inside the 40-candidate list. `wide[i]` maps a candidate position back to the chunk's real position. `chunks[i]` would return the wrong chunks with no error."

## 6.1 Topic 1 answers

**1.1 — What does adversarial mean?**
> "It means the tests attack the system the way a dishonest customer would, instead of only checking the happy path. All tenants share one Qdrant collection, so isolation is my code's job, and the tests try to break it. They store the same sentence in three places — two bots in org A and one in org B — so the vectors are identical and only the filter can separate them. Then they try a forged chatbot ID from another org, a forged org ID, an empty org or bot ID, a delete aimed at another org's document, and a forged bot through the full retrieval pipeline. Every attack must return nothing or raise. Two more tests inspect the code itself, so adding a default to `org_id` or a second unfiltered search fails the build. That's 13 test functions, 17 cases, against a real in-memory Qdrant."

*Follow-up — "Why the same sentence?"* → "If each tenant had different text, a missing filter could still pass, because vector similarity would rank the right tenant first. With identical vectors, the filter is the only thing that can keep the other tenant out."

**1.2 — How do you make sure A never sees B's data?**
> "Three layers. First, every chunk in Qdrant carries `org_id` and `chatbot_id`, and every search builds an AND filter on both. Second, that filter is structural: the search function takes both as required keyword-only arguments, has no filter parameter, and raises on empty values, so an unfiltered search can't be written. Writes and deletes are scoped the same way. Third, the IDs never come from the request: for the dashboard, the org comes from a verified Clerk token mapped to our own database row; for the widget, it comes from the bot key. In Postgres, the ownership check is in the WHERE clause of the query, and another org's bot gets a 404. And I prove it with adversarial tests that were written before the feature."

*Follow-up — "What if a teammate adds a new search function and forgets the filter?"* → "One test reads the vector-store source and checks that every `query_points` call passes a filter, so the new function fails the build even if its own tests pass."

**1.3 — One collection or one per tenant?**
> "One shared collection with a filter. One collection per tenant gives physical separation, but every collection has its own HNSW index and files, paid thousands of times, and every signup becomes a schema operation. Qdrant's recommended pattern for many small tenants is a shared collection with an indexed payload field. The cost is that isolation becomes application logic, which is why I made the filter mandatory in the signature and tested it adversarially. I'd move to collection-per-tenant for a few very large customers, or if a regulation demanded physical separation."

*Follow-up — "What does the payload index do?"* → "Without it, Qdrant checks the filter by scanning, which gets slow and hurts recall as tenants grow. With a keyword index on `org_id` and `chatbot_id`, each filter check during the graph search is a fast lookup."

**1.4 — 194 tests: what do they cover?**
> "The biggest groups are the chat endpoint — streaming, history, idempotent replay, refunds, plan caps — Stripe billing webhooks, the widget and its domain allowlist, monthly metering, bot-key auth, rate limiting, and the 17 isolation cases. It's a mix: unit tests for single functions like metering and key resolution, and integration tests that send real HTTP requests through FastAPI's TestClient into the real routers, auth and SQL, with fake AI providers. Nothing needs Docker: Postgres is SQLite in memory, Qdrant runs in memory, and the rate limiter tests use its fallback path. Honestly, on my current machine 175 pass and the Stripe adapter file needs a missing package, so I'd quote the number from a fresh run. One limit: because the tests use SQLite and create the tables directly, they can't catch a migration that drifted; `alembic check` covers that."

*Follow-up — "Why SQLite and not a real Postgres?"* → "Speed and no Docker, so the tests run on every change. The trade-off is that Postgres-specific behaviour isn't tested; I'd add a small Postgres test job in CI for that."

**1.5 — How do you know the tests work?**
> "A test you've never seen fail proves nothing. So I broke the code on purpose: I removed one condition from the filter and ran the isolation tests. 9 of the 17 cases failed. That's a small mutation test. The structural tests also protect the future: they fail if someone adds a default to `org_id` or a new Qdrant query without a filter."

**1.6 — Empty `org_id`.**
> "It raises a ValueError before any search. An empty string doesn't bypass the filter — Qdrant would look for points whose org ID is literally empty and find none. That's the danger: the caller would get an empty list and think 'no relevant documents', when actually the scoping is broken. I'd rather have a loud stack trace than a silent wrong answer. Uploads and deletes check the same thing."

**1.7 — Postgres vs Qdrant.**
> "Postgres is the system of record: organizations and plans, users and roles, chatbots with their public key and embedding dimension, documents with status and content hash, conversations, messages with citations, monthly usage, subscriptions and webhook events. Qdrant is the search index: one point per chunk with its vector and a payload — org, bot, document, source file, page and text. Each does one job well: Postgres gives transactions and constraints, Qdrant gives fast filtered nearest-neighbour search. Qdrant can be rebuilt from the files; Postgres can't. The risk is that they disagree — for example, a document row deleted but its vectors not yet purged — but every search filters by org and bot, so orphan vectors can't be reached, and a Celery task cleans them up. In production I'd host Postgres on Neon, a managed Postgres with a free tier; the project isn't deployed yet."

**1.8 — The STAR story.** See section 2.11. Score it on: all four parts present, the three actions named (structural filter, server-side IDs, adversarial tests first), a concrete result (17 cases, 9 fail on mutation), and about 2 minutes.

*Follow-up — "What would you do differently?"* → "I'd add Postgres row-level security as defence in depth, so the database itself refuses a query that forgot the org filter. Qdrant has no equivalent, which is why I chose one model applied consistently first."

**1.9 — Another org's bot by ID.**
> "404 Not Found. The query loads the bot with two conditions — the ID and the caller's org — so another org's bot simply isn't found. A 403 would say 'this exists but isn't yours', which confirms the ID is real. A 404 tells an attacker nothing. And I copy `org_id` onto every table, like documents and messages, so every query can filter on a column on the row itself, with no join to forget."

**1.10 — Tests that read the source.**
> "A behaviour test only catches a leak once someone has written the leaking call. The real danger is a second search function added later, with its own passing tests. So one test inspects the function signatures and checks `org_id` and `chatbot_id` are keyword-only with no default, and another reads the vector-store file and checks every Qdrant query passes a filter. It's unusual, and it is a bit brittle, so I kept it narrow: one file and one method. For a bug this expensive, I want to fail at review time, not at incident time."

## 6.2 Topic 2 answers

**2.1 — Why Clerk?**
> "Login is not my product, and it's easy to get wrong: password storage, reset emails, multi-factor authentication, breach handling. Clerk does all of that and has organizations built in, which matches my tenant model. My backend only verifies the tokens Clerk signs. What I give up is a vendor dependency, and I need a mapping step: Clerk's org ID is looked up to find my own organization row, so my database still decides who is a tenant."

**2.2 — Verify a JWT.**
> "First I read the Bearer token from the Authorization header. I take the key ID from the token's header and get the matching public key from Clerk's JWKS endpoint, which I cache for at most an hour. Then I verify the signature, with the algorithm fixed to RS256 by me, never taken from the token, to block the `alg: none` and HS256 attacks. Then I check the claims: expiry, issued-at and not-before with 30 seconds of leeway for clock skew, the issuer so tokens from someone else's Clerk instance fail, and that `sub` is present. Then I read the org ID, look up our own organization row, and return a frozen Principal with our org ID and the role from our database. Every token failure gives the same message; the detail goes to the logs."

*Follow-up — "What is the `alg: none` attack?"* → "The attacker edits the header to say 'no signature' or switches to HS256 and signs with the public RSA key, which anyone has. A library that trusts the header's algorithm accepts it. Passing `algorithms=["RS256"]` explicitly stops both."

**2.3 — Authentication vs authorization.**
> "Authentication is who you are: verifying the Clerk token, or resolving the bot key. Authorization is what you may do: a member can use the dashboard, but deleting a document needs the owner role, which `require_owner` checks and returns 403 for. Loading a bot only if it belongs to your org is also authorization."

**2.4 — The public widget key.**
> "It's public by design — it's in a script tag on the customer's site. So I don't rely on secrecy; I limit its power. It can only chat with one bot: it can't read documents, conversations or settings. Abuse is limited by a per-key rate limit of 20 per minute and the org's monthly message cap. It's read from the database on every request with no cache, so rotating it revokes it on the next message. The owner can also restrict which websites may use it, and disable the bot. And it's generated with Python's `secrets` module, never logged — logs use a short SHA-256 fingerprint."

**2.5 — Why look the org up after verifying?**
> "A valid token proves who Clerk says you are; my database decides whether that's a tenant here. If I delete or off-board an org, every token for it stops working immediately, without waiting for Clerk. It also means my code uses my own UUID for the org, not Clerk's string."

**2.6 — 401 / 403 / 500.**
> "401 when the token is missing, malformed, expired or badly signed — with a `WWW-Authenticate: Bearer` header so the client refreshes its session. 403 when the user is authenticated but not allowed: no active org, an org I don't know, or a member trying an owner-only action. A 401 there would make the client refresh forever. 500 when my server isn't configured, like a missing JWKS URL, because my misconfiguration must never look like a bad user token."

**2.7 — Dependency vs middleware.**
> "Middleware runs on every path, including health checks, the docs and the Stripe webhook, which authenticates differently. So it needs a list of exempt paths, and those lists are a classic source of auth bypasses. I use a FastAPI dependency attached to the whole router instead. The risk is the opposite: a route outside a protected router would be public. Attaching it at router level means you'd have to forget a whole router, not one endpoint."

## 6.3 Topic 3 answers

**3.1 — Why a queue?**
> "Ingestion takes minutes — extract, chunk, embed hundreds of chunks — and the API must answer in milliseconds. In the request, the browser would time out, the CPU work would slow every chat, and a restart would lose the work. So the upload endpoint saves the file, creates the document row as PENDING, commits, publishes a message with just the document ID to Redis, and returns. A Celery worker picks it up and runs the pipeline. FastAPI's BackgroundTasks wouldn't work well: it runs inside the API process, so a restart loses the task and embedding competes with chat requests."

**3.2 — Worker dies mid-document.**
> "Celery is configured with late acknowledgement: the worker confirms the message only after the task finishes. If it dies halfway, the message goes back to the queue and another worker runs it again. That's only safe because ingestion is idempotent: point IDs are UUIDv5 from org, bot, document and chunk number, so the re-run overwrites the half-finished chunks instead of duplicating them. If the whole machine loses power, the row can stay in PROCESSING with nothing working on it, so there's a task that re-queues documents stuck in PROCESSING for over 45 minutes. Honestly, it's run by hand today; scheduling it is part of deployment."

**3.3 — Retry or not.**
> "I classify first. Temporary failures retry: a provider rate limit, timeout or 5xx — anything my error types mark retryable — and Qdrant being unavailable. Permanent ones fail immediately with a readable message: a scanned or encrypted PDF, a wrong API key, a missing file, or the 25-minute time limit. Retries are at most three, with exponential backoff — 10, 20, 40 seconds — plus 25% random jitter, so 50 documents that failed in one outage don't all retry in the same second and knock the service over again."

**3.4 — Redis.**
> "Two jobs. It's the Celery broker, the queue between the API and the worker. And it holds the rate limiter's token buckets, updated by a Lua script so each check is atomic. If Redis goes down, uploads can't be queued, but chat keeps working: the rate limiter fails open to an in-process bucket and logs a warning, because the money — the monthly cap — is protected in Postgres."

**3.5 — async vs threads vs processes.**
> "Async for waiting: a chat request mostly waits on Qdrant and the LLM, so one event loop serves many at once. Threads for blocking code inside async: the bge model's encode runs through `asyncio.to_thread`, and every database call in the chat endpoint through `run_in_threadpool`. Torch releases the GIL in its C code, so the thread really runs in parallel. Processes for long CPU work: ingestion runs in the Celery worker, outside the API. If I called `time.sleep(5)` in an async endpoint, the whole process would freeze for five seconds, because async is cooperative."

**3.6 — Commit first, ID only.**
> "If I published first, a fast worker could look for the row before the transaction is visible and fail. Commit first, publish second: the worst case is a document stuck in PENDING, which is visible and can be re-queued. I send only the ID because a message is a snapshot that can be stale, because the queue isn't a private place for file contents, and because Redis keeps messages in memory. And messages are JSON, not pickle, because unpickling can run code — anyone who could write to Redis could run code on my worker."

**3.7 — MATERIA vs Multi-Mind.** The user's own answer. Coach the shape: *"In MATERIA I used Celery for [task]; here for document ingestion. The difference is [one thing: retries / acks / what triggers it / what the worker does]."*

## 6.4 Rapid-fire answers

1. One shared collection, separated by a filter.
2. `org_id` and `chatbot_id`.
3. AND: every condition must hold.
4. So they can't be left out (no default) and can't be swapped by position (keyword-only).
5. It raises a `ValueError`; it never searches.
6. 13 functions, 17 cases (two are parametrized).
7. So the vectors are identical and only the filter can keep other tenants out.
8. A real Qdrant running in memory (`:memory:`), not a mock. No Docker.
9. 175 pass; `test_stripe_provider.py` can't run because the `stripe` package isn't installed.
10. 404, so the attacker can't tell the bot exists.
11. RS256 only, passed explicitly.
12. Signature, `exp`, `iat`/`nbf` (30 s leeway), `iss` when configured, `sub` required. Not `aud`.
13. Our database decides who is a tenant; a deleted org stops working at once.
14. `pk_` + 32 random bytes from Python's `secrets` module.
15. `X-Bot-Key`; so the server never has to guess which kind of credential it holds.
16. PENDING, PROCESSING, READY, FAILED.
17. Acknowledges the message only after the task finishes, so a crash re-queues it; safe because ingestion is idempotent (deterministic point IDs).
18. 3 retries; 10 s, 20 s, 40 s, each ±25% jitter.
19. Celery broker and rate limiter.
20. `asyncio.to_thread`.

---

# PART 7 — Code drill solutions

**How these were tested:** each solution below was saved as a file and run with `pytest`, using the project's Python (`backend\.venv\Scripts\python.exe -m pytest drill1.py drill2.py drill3.py`). **8 tests passed.** No server, Docker or Redis was needed.

## Drill 1 (Topic 1) — The tenant filter + one isolation test (8–10 minutes)

**Task:** Write a function that builds a Qdrant filter requiring both `org_id` and `chatbot_id` (raise on empty values). Then write a test that stores **the same vector** for two orgs and proves a forged bot ID from another org returns nothing.

**Solution:**

```python
from qdrant_client import QdrantClient, models

def scope_filter(org_id: str, chatbot_id: str) -> models.Filter:
    if not org_id or not chatbot_id:          # empty scope: fail loudly
        raise ValueError("org_id and chatbot_id are both required")
    return models.Filter(must=[               # must = AND
        models.FieldCondition(key="org_id", match=models.MatchValue(value=org_id)),
        models.FieldCondition(key="chatbot_id", match=models.MatchValue(value=chatbot_id)),
    ])

client = QdrantClient(":memory:")             # real Qdrant, in-process
client.create_collection("chunks", vectors_config=models.VectorParams(
    size=4, distance=models.Distance.COSINE))
same = [1.0, 0.0, 0.0, 0.0]                   # SAME vector for both tenants, on purpose
client.upsert("chunks", points=[
    models.PointStruct(id=1, vector=same, payload={"org_id": "A", "chatbot_id": "a1"}),
    models.PointStruct(id=2, vector=same, payload={"org_id": "B", "chatbot_id": "b1"}),
])

def search(org_id, chatbot_id):
    return client.query_points("chunks", query=same,
        query_filter=scope_filter(org_id, chatbot_id), limit=50).points

def test_forged_bot_id_from_another_org_returns_nothing():
    assert search("A", "b1") == []            # A's org + B's real bot -> empty
```

(The tested file also had `test_org_a_sees_only_its_own_chunk` → `[1]`, and `test_empty_scope_raises`.)

**Explain aloud:** "The filter has two `must` conditions, which means AND: a point must match the org and the bot. Empty values raise, because an empty string would silently match nothing. In the test I store the same vector for two orgs, so similarity can't separate them — only the filter can. Then I search as org A but with org B's real bot ID. B's point fails the org condition, A's point fails the bot condition, so the result is empty. I ask for 50 results so no leak can hide behind the first one. In my project, the filter is built inside `search`, and `org_id` and `chatbot_id` are required keyword-only arguments."

**Checklist (score /5):**

| Points | What must be there |
|---|---|
| 1 | Two conditions inside `must` (not `should`, which would be OR) |
| 1 | Empty values raise an error |
| 1 | Test data: the **same** vector or text in both tenants |
| 1 | The attack: own org + another org's real bot ID → assert empty |
| 1 | Clear spoken explanation of **why** AND gives the empty result, and a high limit |

**Common mistakes:** using `should` (OR) — then org A + bot B1 returns B's chunk, **a real leak**; different vectors per tenant (test passes for the wrong reason); `limit=1`; checking only that A's own chunk comes back, never that B's doesn't.

## Drill 2 (Topic 2) — The JWT verification steps (spoken, 3 minutes)

**Task:** Say the steps in order. Code is optional.

**The steps (score one point per group, /5):**

1. Read `Authorization: Bearer <token>`; missing → 401.
2. Take `kid` from the token header; get the public key from Clerk's **JWKS** (cached, refreshed at least hourly).
3. Verify the signature with **`algorithms=["RS256"]` fixed by us**.
4. Check claims: `exp`, `iat`/`nbf` with **30 s leeway**, **`iss`**, `sub` required (not `aud`).
5. Read the org ID → look up **our** organization row (unknown → 403) → return a Principal with **our** UUID and the DB role. Same error message for every token failure.

**Optional code (tested):**

```python
import jwt   # PyJWT

def verify(token: str, public_key, issuer: str) -> dict:
    return jwt.decode(token, public_key,
                      algorithms=["RS256"],        # never read from the token
                      issuer=issuer, leeway=30,
                      options={"require": ["exp", "iat", "sub"], "verify_aud": False})
```

The tested file generated an RSA key pair and checked four cases: a good token passes; an **expired** token raises `ExpiredSignatureError`; a token from **another issuer** raises `InvalidIssuerError`; an **`alg: none`** token raises `InvalidAlgorithmError`.

**Explain aloud:** "I fix the algorithm to RS256 myself, so a token that says 'none' or 'HS256' is rejected. I check expiry with a little leeway for clock skew, the issuer so another Clerk instance's tokens fail, and that the subject exists. After this I still look the org up in my own database."

## Drill 3 (Topic 3) — A Celery task with retry and backoff (5 minutes)

**Task:** Write a Celery task that runs the ingestion, retries on a temporary error up to 3 times with exponential backoff, and returns a result.

**Solution (core, about 8 lines):**

```python
from celery import Celery

app = Celery("demo", broker="redis://localhost:6379/0")
app.conf.update(task_serializer="json", accept_content=["json"], task_acks_late=True)

class TransientError(Exception): ...          # e.g. Qdrant restarting, a 429

@app.task(bind=True, max_retries=3)
def ingest_document(self, document_id: str) -> str:
    try:
        do_ingestion(document_id)             # parse, chunk, embed, upsert
    except TransientError as exc:
        raise self.retry(exc=exc, countdown=10 * 2 ** self.request.retries)
    return "ready"
```

(The tested version used `task_always_eager=True`, which runs tasks immediately in the same process, so no Redis was needed; a fake `do_ingestion` failed twice and then succeeded, and the task returned `"ready"` after 3 calls.)

**Explain aloud:** "`bind=True` gives the task `self`, so it can see how many retries happened and call `retry`. On a temporary error, `self.retry` re-publishes the message with a countdown of 10, 20, then 40 seconds — exponential backoff — and gives up after 3 retries. I only catch temporary errors; a scanned PDF would fail at once. The argument is only the document ID, messages are JSON, and `acks_late` re-queues the task if the worker dies, which is safe because ingestion is idempotent. In my project I also add random jitter of 25% and set the document status to PENDING between attempts."

**Scoring:** 5 = `bind=True` + `max_retries` + `self.retry(exc=…, countdown=…)` with growing delay + only the ID as argument + explained (including what is *not* retried). 4 = fixed countdown, or retries every exception. 3 = works but no backoff and no explanation of what to retry.

**Common mistakes:** forgetting `bind=True` (no `self`); `self.retry(...)` without `raise`; catching every `Exception` (a scanned PDF retries forever); passing the whole document object as the argument.

---

# PART 8 — Numbers and honest limits (Day 4)

## 8.1 Numbers to know

| Number | Meaning | Where in code |
|---|---|---|
| 1 | Qdrant collections for all tenants | `core/vectorstore.py` |
| 2 | Required scope fields: `org_id`, `chatbot_id` (+ optional `document_id`) | `core/vectorstore.py` |
| 3 | Payload fields with a keyword index: `org_id`, `chatbot_id`, `document_id` | `core/vectorstore.py` |
| 128 | Points per upsert request to Qdrant | `core/vectorstore.py` |
| **13 / 17** | Isolation test **functions** / test **cases** (two parametrized) | `tests/test_isolation.py` |
| 3 | Seeded places with the same sentence: org A bot A1, org A bot A2, org B bot B1 | `tests/test_isolation.py` |
| 50 | Search limit in the isolation tests (far above the 3 seeded chunks) | `tests/test_isolation.py` |
| 16 | Stub embedder dimension in the isolation tests | `tests/test_isolation.py` |
| 9 of 17 | Isolation cases that failed when one filter condition was removed (recorded in `LEARNING.md`) | `LEARNING.md` |
| **194** (CV) / **175** | Tests on the CV / tests that pass on this machine today (+ one file that can't run) | `backend/tests/` |
| 36 · 39 · 29 · 23 · 17 · 9 · 5 | Cases in chat · billing · widget · limits · bot_key · rate_limit · health | `backend/tests/` |
| ~13 s | Time for the whole suite here, no Docker | — |
| RS256 | The only accepted Clerk token algorithm | `security/clerk.py` |
| 30 s | Clock-skew leeway for token times | `security/clerk.py` |
| 3,600 s | Max time a fetched JWKS key set is trusted | `config.py` |
| ~60 s | Typical Clerk session-token lifetime (why short expiry is the revocation story) | `security/clerk.py` docstring |
| 401 / 403 / 404 / 500 | Bad token · authenticated but not allowed · another org's resource · auth not configured | `security/clerk.py`, `api/chatbots.py` |
| `pk_` + 32 bytes | Bot key format (`secrets.token_urlsafe`) | `db/tables.py` |
| 16 | Hex characters of SHA-256 in the key fingerprint (logs, rate-limit key) | `security/bot_key.py` |
| 25 MB | Max upload size | `config.py` |
| 4 | Document statuses: PENDING, PROCESSING, READY, FAILED | `db/tables.py` |
| 3 | Max ingestion retries | `workers/ingest_tasks.py` |
| 10 / 20 / 40 s, ±25% | Backoff per retry, with jitter | `workers/ingest_tasks.py` |
| 25 / 30 min | Soft / hard task time limit | `workers/celery_app.py` |
| 1 | Prefetch: tasks a worker takes at a time | `workers/celery_app.py` |
| 45 min | "Stuck in PROCESSING" threshold for re-queueing | `workers/ingest_tasks.py` |
| 500 | Max characters of the error text stored on a failed document | `workers/ingest_tasks.py` |
| 1 h | How long Celery results are kept in Redis | `workers/celery_app.py` |
| 2 | Redis jobs: Celery broker, rate limiter | `celery_app.py`, `security/rate_limit.py` |

## 8.2 Honest limits (say them before the interviewer finds them)

- **The "194" needs re-checking.** 175 pass here; `test_stripe_provider.py` needs the `stripe` package. Run the full suite before the interview and quote what you see.
- **Isolation is application logic**, not physical separation. It is enforced by the signature and tested adversarially, but there is **no Postgres row-level security** yet (a good defence-in-depth next step).
- **Tests use SQLite, not Postgres**, and build tables with `create_all`, not Alembic, so they can't catch migration drift or Postgres-only behaviour.
- **The mutation result (9 of 17) is recorded in `LEARNING.md`**; it was a manual run, not an automated mutation-testing tool in CI.
- **No organization-provisioning code in the backend.** The auth code requires an `organizations` row whose `clerk_org_id` matches the token, but no endpoint or Clerk webhook in `backend/app/` creates that row. **Check how your org rows were created before the interview** (a manual insert? a planned webhook?), and be ready to say it plainly.
- **The bot key is public**; the origin allowlist only stops copying it into another website **from a browser**. A custom script can send any headers. Rate limit and monthly cap bound the abuse.
- **`requeue_stuck_documents` is not scheduled** (no Celery Beat yet); it runs by hand.
- **Not deployed.** Neon is the planned production Postgres; today Postgres runs in Docker.
- **Windows workers need `--pool=solo`** (one task at a time, no `fork()`); production on Linux would use the default pool.

---

# PART 9 — Glossary (new terms used today)

Terms already defined on Days 1–3 (RAG, embedding, Qdrant, HNSW, payload, idempotent, async generator, `Depends`, Protocol, factory, `retryable`, event loop, `run_in_threadpool`) are only repeated here when today adds something.

| Term | Plain-English meaning |
|---|---|
| **Acknowledge (ack)** | A worker telling the broker "I've handled this message, delete it." |
| **`acks_late`** | Celery setting: acknowledge **after** the task finishes, so a crash puts the message back in the queue. Needs an idempotent task. |
| **Adversarial test** | A test that attacks the system like a dishonest user would (forged IDs, empty values), instead of only checking normal use. |
| **Alembic** | The tool that applies versioned database schema changes (migrations). |
| **Algorithm confusion attack** | Changing a JWT's `alg` to `none` or `HS256` so a careless verifier accepts a forged token. |
| **AND / `must`** | In a Qdrant filter, `must` means every condition must be true. `should` means at least one (OR). |
| **Authentication** | Proving **who** you are. |
| **Authorization** | Deciding **what** you may do. |
| **Bearer token** | A token sent as `Authorization: Bearer <token>`; whoever holds it is treated as the user. |
| **Broker** | The service that holds the queue of task messages (Redis here). |
| **Celery** | A Python library for running functions (tasks) in separate worker processes, fed by a queue. |
| **Celery Beat** | Celery's scheduler for running tasks on a timetable. Not set up yet. |
| **Claim** | One fact inside a JWT's payload, e.g. `sub`, `exp`, `org_id`. |
| **Clerk** | A hosted login service with organizations; it signs session tokens that our backend verifies. |
| **Clock skew / leeway** | Small differences between servers' clocks; leeway is the few seconds of tolerance we allow. |
| **Content hash** | A fingerprint of a file's bytes; the same file gives the same hash, so re-uploads are detected. |
| **CSPRNG** | A random generator safe for security (Python's `secrets`). `random` is predictable. |
| **Denormalising** | Copying a value (like `org_id`) onto several tables so queries don't need a join. |
| **Event loop** | Python's scheduler for async code; runs one coroutine until it awaits, then another. |
| **Existence oracle** | A response that leaks whether something exists (e.g. 403 vs 404). |
| **Exponential backoff** | Waiting longer after each failure: 10 s, 20 s, 40 s… |
| **Fingerprint (key)** | A short hash of a secret, safe to log; it can't be turned back into the key. |
| **Fixture (pytest)** | A function that prepares test data or objects and passes them to tests by parameter name. |
| **GIL** | Global Interpreter Lock: only one thread runs Python code at a time. C libraries like torch release it while computing. |
| **HS256** | JWT signing with one shared secret; whoever can verify can also forge. |
| **`inspect` (module)** | Python's tool for examining code, e.g. a function's parameters. Used by the structural tests. |
| **Integration test** | A test of several real parts working together (e.g. HTTP request → router → auth → SQL). |
| **Jitter** | A small random change added to retry delays so many retries don't happen at the same instant. |
| **JWKS** | JSON Web Key Set: a URL where the issuer publishes its public keys. |
| **JWT** | JSON Web Token: `header.payload.signature`. Readable by anyone; can't be changed without breaking the signature. |
| **`kid`** | Key ID in a JWT header; says which public key from the JWKS to use. |
| **Key rotation** | Replacing signing keys over time; the new `kid` appears and verifiers fetch it. |
| **Lua script (Redis)** | A small program run inside Redis as one atomic step. |
| **Middleware** | Code that runs around **every** request in a web app. |
| **Mock** | A fake object that returns whatever you tell it. Not used for Qdrant in the isolation tests. |
| **Multi-tenant** | Many customers (tenants) share one system and its databases; each sees only its own data. |
| **Mutation testing** | Breaking the code on purpose to check that the tests notice. |
| **Neon** | A hosted Postgres service with a free tier. Planned for production. |
| **Parametrize (pytest)** | Run one test function several times with different inputs; each run is a separate test case. |
| **Payload index** | An index on a payload field in Qdrant, so filtering on it is fast. |
| **Pickle** | Python's object serialization format; loading it can run code, so it's unsafe for queues. |
| **Principal** | The verified identity of a request: our org ID, the user and the role. |
| **Prefetch** | How many messages a worker reserves ahead of time (1 here). |
| **Public key / private key** | Asymmetric pair: the private key signs, the public key verifies. |
| **RS256** | JWT signing with RSA + SHA-256: private key signs, public key verifies. |
| **Row-level security (RLS)** | A Postgres feature where the database itself filters rows by tenant. Not used yet. |
| **Schema operation** | Changing the structure of a database (creating a table or collection), not just its data. |
| **SQLite (in memory)** | A tiny database that runs inside the Python process; used in tests instead of Postgres. |
| **STAR** | Situation, Task, Action, Result: a structure for telling a work story in an interview. |
| **Structural test** | A test that checks the **code's shape** (signatures, source text) instead of its output. |
| **Stub embedder** | A fake embedder that turns text into fixed numbers, with no model. |
| **System of record** | The database that holds the true, authoritative data (Postgres here). |
| **Task (Celery)** | A function registered with Celery that a worker can run. |
| **Tenant** | One customer organization. |
| **`TestClient`** | FastAPI's in-process HTTP client for tests: real requests, no server, no network. |
| **Thundering herd** | Many clients retrying at the same moment and overloading a recovering service. |
| **UUIDv5** | An ID made by hashing a name; the same inputs always give the same ID. |
| **Worker** | A separate process that takes tasks from the queue and runs them. |
| **`X-Bot-Key`** | The dedicated header carrying the widget's public bot key. |
