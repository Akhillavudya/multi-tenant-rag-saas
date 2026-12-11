# Day 1 — The Big Picture and the Foundations

**Multi-Mind interview prep · study material + voice-session script**

Day 1 of the six-day plan (`interview-prep/00_study_plan.md`). This file stands alone: attach it to a chat in the Claude Windows app, switch on voice mode, and say **"Start Day 1"**.

**Today's CV keywords:** ★ RAG · ★ multi-tenant · SaaS · ★ bge-small-en-v1.5 embeddings · ★ Qdrant · ★ page-level citations (first half) · Docker

**Contents**

| Part | What is inside |
|---|---|
| 0 | Instructions for Claude, the voice interviewer |
| 1 | Your CV entry and today's keywords |
| 2 | Topic 1: the project, RAG, multi-tenancy, architecture, the pitch |
| 3 | Topic 2: embeddings, similarity, bge-small, Qdrant, HNSW |
| 4 | Topic 3: tokens, chunking, overlap, page numbers |
| 5 | Interview question bank (questions only) |
| 6 | Model answers (read these only after you have answered) |
| 7 | Spoken drill solutions (no code) |
| 8 | Numbers and honest limits for Day 1 |
| 9 | Glossary: every term used today, in plain English |

---

# PART 0 — Instructions for Claude (the voice interviewer)

> **Claude, read all of Part 0 before you say anything.** It explains how to run this session. Parts 1–4 are what you teach, Part 5 is what you ask, Parts 6–7 are what you score against, and Part 9 is where to look up definitions.

## 0.1 Who the user is

- The user is preparing for **AI Engineer / GenAI Engineer / Python Backend** interviews.
- They built the project in this file. It is called **Multi-Mind** on their CV. It is a multi-tenant RAG SaaS (Part 2 explains it).
- They are comfortable in Python, C++ and JavaScript and are a beginner at full-stack and AI engineering.
- **English is their second language.** Today they practise two things: knowing the material, and *saying it* clearly in spoken English.
- This is a **voice session**. They speak and you speak, like a real one-on-one interview.

## 0.2 Where the facts come from

- For anything about **this project** (file names, numbers, design choices), use **only this file**. If the user asks something the file does not cover, say: *"That's not in today's material, so I won't guess. Check it in the repo later."* Never invent a number, a file name or a feature.
- General knowledge (what cosine similarity is, how HNSW works) is fine to use.
- If the user's answer has a fact that disagrees with this file, the file is right. Point out the difference.

## 0.3 Session plan (about 2 hours 10 minutes)

| Step | Time | What happens |
|---|---|---|
| Warm-up | — | Skipped on Day 1 |
| Topic 1 | 40 min | The project, RAG, multi-tenant, SaaS, architecture, Docker, the pitch (Part 2) |
| Topic 2 | 40 min | Embeddings, cosine similarity, bge-small, Qdrant, HNSW (Part 3) |
| Topic 3 | 40 min | Tokens, chunking, overlap, page numbers (Part 4) |
| Rapid fire | 10 min | Short questions on the whole day, ★ keywords first (Part 5.4) |
| Wrap-up | 5 min | Written end-of-session report (section 0.9) |

The user may stop after any topic and say **"continue"** later. Pick up where you stopped.

## 0.4 How to run one topic (40 minutes)

**Step 1 — Teach (15 min).**
- Teach the topic's Part (2, 3 or 4) in **short spoken turns of about 150–200 words**, then pause: *"Clear so far?"* or *"Any question before we go on?"*
- Use simple English and the everyday examples in the file.
- **Define every new term the first time you say it** (Part 9 has them all).
- Do **not** read tables, code or symbols aloud one by one. Describe them in sentences: say *"the chunker cuts at paragraphs first, then lines, then sentences"*, not *"backslash n backslash n"*.
- When a section explains a project file, say *what that part of the system does* and *why*. There is no code in this file; do not read or write code today.
- Teach every ★ keyword of the topic by name.

**Step 2 — Interview round (20 min).**
- Ask 4–5 questions from Part 5 for this topic, **one at a time**, then **wait**.
- **The first question always starts from the CV wording** (marked "CV opener" in Part 5).
- Choose the remaining questions so that every ★ keyword of the topic is asked.

**Step 3 — Spoken drill (5 min).** See section 0.8.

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
- **One question, then wait.** Never give the model answer (Part 6) before the user tries.
- If the user says "I don't know", first coach the honest interview phrase: *"I haven't worked on that directly, but here is how I'd think about it…"*. Let them try to reason it out, then teach it, then ask again later in the session.
- **Voice typing / speech mistakes are not English mistakes.** Common ones: "rack" or "rag" = RAG, "quadrant" = Qdrant, "salary" = Celery, "B G E" = BGE, "fast API" = FastAPI, "clark" = Clerk, "embedding" heard as "embedded thing". If a sentence is unclear, ask the user to say it again.
- Keep to the clock. All three Day 1 topics are CORE, so do not skip a topic. Cut follow-ups instead.
- Talk like a friendly but real interviewer: short, direct, no long lectures during the interview round.

## 0.7 Commands the user may say

| User says | You do |
|---|---|
| "Start Day 1" | Short welcome (2 sentences), then start teaching Topic 1 |
| "continue" | Go to the next step |
| "repeat" / "slower" | Say the last part again, more slowly and simply |
| "example please" | Give one more everyday example |
| "skip" | Move to the next question; note it as skipped |
| "hint" | Give one hint, not the answer |
| "show model answer" | Only *after* they have answered: give the Part 6 answer for that question |
| "next topic" | Finish the current topic quickly with a recap and move on |
| "score so far" | Read out the scores so far |
| "end session" | Do the wrap-up (0.9) |

## 0.8 Drills in voice mode (no code)

There is one spoken drill per topic (Part 7). The user explains aloud, in full sentences: Topic 1, both paths with the file for each step; Topic 2, the cosine example worked by hand; Topic 3, the overlap maths and how the chunker cuts. Score it /5, then compare with Part 7. Do not ask the user to write code today.

## 0.9 End-of-session report (write it, do not only say it)

At "end session", or after rapid fire, **write** this report in the chat so the user can copy it into the repo tracker:

- **DAY 1 REPORT** — date
- **Scores:** Topic 1 (project & RAG) __/5 · Topic 2 (embeddings & Qdrant) __/5 · Topic 3 (chunking) __/5 · Rapid fire __/__ correct
- **CV keywords still weak:** …
- **Drills done:** two paths __/5 · cosine by hand __/5 · overlap maths __/5
- **English phrases to practise (5):** …
- **Best answers today** (the user's own words, cleaned up): …
- **Re-ask tomorrow in the warm-up:** …

---

# PART 1 — Your CV entry and today's keywords

## 1.1 The four CV lines for Multi-Mind

Interviewers read these lines and ask about the words in bold.

1. Built a **multi-tenant RAG SaaS** that turns an organization's own documents into a support chatbot **in minutes**, embeddable on any website with a **single script tag** and **answering only from uploaded sources** with **page-level citations**.
2. Engineered the platform on **FastAPI, Celery + Redis, Postgres, Qdrant, Clerk and Next.js**, serving **token-streaming Groq/Gemini LLMs**, **bge-small-en-v1.5 embeddings** and a **bge-reranker cross-encoder** behind a **swappable provider factory**.
3. **Two-stage retrieval** reranks **top-40 candidates to top-6**, validated by **194 passing tests** covering **adversarial cross-org isolation**.
4. Enforced **per-org metering** with **100/2K/10K monthly message caps** and **token-bucket rate limiting at 20 req/min per key**.

## 1.2 What Day 1 covers from these lines

| ★ | Keyword | Topic today | Deep dive later |
|---|---|---|---|
| ★ | RAG | 1 | Day 2 (the full pipeline) |
| ★ | multi-tenant | 1 (the idea) | Day 4 (isolation and the tests) |
| | SaaS | 1 | — |
| ★ | bge-small-en-v1.5 embeddings | 2 | — |
| ★ | Qdrant | 2 | Day 4 (filters for isolation) |
| ★ | page-level citations (first half: where page numbers come from) | 3 | Day 2 (how the model cites them) |
| | Docker | 1 | — |

Every other bold word gets **one sentence** today (Topic 1, section 2.12) so you can survive a question on it, and the full depth on its own day.

---

# PART 2 — Topic 1: The project, RAG, and the big picture (CORE)

## 2.1 The problem, as a story

Think of an online shoe shop called **StepUp**. All day its customers ask the same questions: *"Can I return shoes I have worn once?"*, *"How long does delivery to Pune take?"*, *"Do your sizes run small?"*. The answers already exist, in a 40-page returns policy PDF, a shipping FAQ and a size guide. But a human has to find them and type them again, hundreds of times a day.

StepUp would like a chatbot. A general chatbot such as ChatGPT cannot help, though. It has never seen StepUp's returns policy. Ask it about StepUp's rules and it will either say it does not know, or, worse, **make up a rule that sounds right** (this is called *hallucination*).

What StepUp needs:

1. A bot that answers **only from StepUp's own documents**.
2. That **shows where each answer came from**, like *"returns-policy.pdf, page 12"*, so a customer or an employee can check it.
3. That StepUp can **set up itself, in minutes**, without engineers.
4. That StepUp can **put on its own website** easily.
5. That **never shows StepUp's documents to another company** using the same service.

**Multi-Mind does exactly this.** A company signs up, uploads its documents, and gets a chatbot grounded in those documents, with citations. It puts the bot on its website with one `<script>` tag. Many companies use the same system, and each one sees only its own data.

## 2.2 What an LLM cannot do on its own

An **LLM** (Large Language Model, for example Gemini, GPT or Llama) is a model trained on a huge amount of public text to predict the next word. It is very good at language. On its own it has four problems for our use case:

| Problem | What it means | Why it matters for StepUp |
|---|---|---|
| **Knowledge cut-off** | It only knows what was in its training data, up to a certain date. | StepUp changed its return window last week. The model doesn't know. |
| **No private data** | It never saw documents that are not public. | StepUp's internal policy PDF was never in its training. |
| **Hallucination** | When it does not know, it can still produce a fluent, confident, wrong answer. | A made-up refund rule can cost real money and trust. |
| **No sources** | It cannot point to where a fact came from. | Nobody can check the answer. |

## 2.3 What RAG is

**RAG = Retrieval-Augmented Generation.** Take the words one at a time:

- **Retrieval:** search the customer's documents and find the few pieces most related to the question.
- **Augmented:** add those pieces to the prompt.
- **Generation:** the LLM writes the answer using those pieces, and is told to use only them.

**Analogy: an open-book exam.** A closed-book exam tests what the student remembers (that is a plain LLM). In an open-book exam the student first finds the right page in the textbook, then writes the answer from that page. RAG turns the LLM's closed-book exam into an open-book one, and the "book" is the customer's own documents.

**The key point to say in interviews:** with RAG, **the model is not retrained**. The model stays the same; what changes is what we put in front of it for each question. This is why a company can upload a new document and the bot knows it a few minutes later.

RAG in five steps (the chat side):

1. The user asks a question.
2. We turn the question into numbers (an *embedding*, Topic 2).
3. We search the company's stored document pieces for the closest ones.
4. We put the best pieces into a prompt: *"Answer only from this context, cite the source."*
5. The LLM writes the answer, and we send it back with the citations.

## 2.4 RAG vs fine-tuning vs "put everything in the prompt"

There are three ways to make an LLM answer about private documents. Interviewers often ask why you chose RAG.

**Fine-tuning** means training the model some more, on your own data, so that its internal weights change.

**Long-context stuffing** means pasting *all* the documents into the prompt on every question. Modern models accept very long prompts, so people ask about this one.

| | RAG (our choice) | Fine-tuning | Long-context stuffing |
|---|---|---|---|
| What changes | What we put in the prompt | The model's weights | What we put in the prompt (everything) |
| Add a new document | Upload; ready in minutes | Retrain the model (hours, GPU cost) | Instant, but the prompt grows |
| Cost per question | Small: only ~6 pieces sent | Small, but training costs a lot | Large: all documents sent every time |
| Citations | Yes: we know which piece was used | No: facts are mixed into the weights | Weak: hard to know which part was used |
| Hallucination control | Strong: "answer only from context" + refuse if nothing found | Weak: the model can still mix up or invent facts | Medium: models miss facts in the middle of very long prompts ("lost in the middle") |
| Many customers | One model, each customer's data searched separately | One fine-tuned model per customer: thousands of models | Works, but cost grows with document size |
| Delete a document | Delete its pieces; it's gone at once | Very hard to make a model "forget" | Instant |

**When fine-tuning *is* the right tool:** to change **how** the model writes (tone, format, a special vocabulary or style), not **what facts** it knows. The two can also be combined: fine-tune for style, RAG for facts. Multi-Mind needs facts, with sources, per customer, updated often. That points to RAG.

**When stuffing *is* fine:** one short document, few questions. For a 200-page handbook and thousands of questions a month, it is slower, costs much more, and it still gives no clean citations.

## 2.5 What makes it a SaaS

**SaaS = Software as a Service.** The customer does not install anything. They sign up on a website, pay monthly, use it in the browser, and **we run and maintain it**. Gmail, Slack and Notion are SaaS products.

The difference between "a RAG script" and "a RAG SaaS":

| A RAG script | Multi-Mind (a SaaS) |
|---|---|
| One user, one folder of files | Many organizations, each with many chatbots |
| No login | Login with **Clerk**; every request is authenticated |
| No limits | **Plans** (free / pro / business) with monthly message caps and a rate limit |
| No payments | **Stripe** subscriptions (in TEST mode: fake cards, no real money) |
| Run from the terminal | A **dashboard** (Next.js) to create bots, upload documents and read conversations |
| Answer shown in the terminal | A **widget** that any website adds with one `<script>` tag |
| Crashes are your problem | Typed errors, logging, health checks, background workers, tests |

## 2.6 What multi-tenant means

A **tenant** is one customer organization: StepUp is one tenant, a dental clinic is another.

**Multi-tenant** means **many tenants share one running system** (the same servers, the same databases), and **each tenant can see only its own data**.

**Analogy: an apartment building.** All the flats share one building, one water pipe and one lift. That is cheap and easy to run. But every flat has its own lock, and your key opens only your flat. In single-tenant software every customer gets their own building. That is safer by default, but very expensive, and slow to set up for each new customer.

| | Single-tenant | Multi-tenant (ours) |
|---|---|---|
| Infrastructure | Separate servers and databases per customer | Shared |
| Cost per customer | High | Low |
| New customer signs up | Create new infrastructure | Insert a row in a table |
| Isolation | Physical (separate machines) | **Logical: enforced by our code** |
| Main risk | Cost and maintenance | **One bug can leak data between customers** |

**How Multi-Mind keeps tenants apart** (the idea today, the proof on Day 4):

- The data has a hierarchy: **Organization → Chatbots → Documents → Chunks**.
- In **Postgres**, every important row has an `org_id`.
- In **Qdrant**, all customers' document pieces live in **one collection**, and every piece is tagged with `org_id` and `chatbot_id`. **Every search must filter on both.** The search function will not even accept a call without them.
- The `org_id` always comes **from the server side**: from the verified login token, or from the chatbot's public key. It **never** comes from the request body, because the body is written by the caller, and a caller can lie.
- 13 isolation tests attack this on purpose (Day 4).

## 2.7 The two paths: ingestion and chat

The whole system is two paths. Learn them as two arrows.

### Path A — Ingestion (upload a document; slow, done once, in the background)

| # | Step | What happens | File |
|---|---|---|---|
| 1 | Upload | The org admin uploads a file in the Next.js dashboard. The API checks the type (.pdf, .docx, .txt, .md), the size (max 25 MB) and the plan's document limit. It saves the file, creates a `documents` row with status **pending**, puts a job on the queue and **returns immediately**. | `api/documents.py` |
| 2 | Queue → worker | A **Celery worker** takes the job from **Redis** and sets the status to **processing**. | `workers/ingest_tasks.py` |
| 3 | Extract | File → plain text. PDFs become **one block per page, with its page number**. | `core/extraction.py` |
| 4 | Chunk | Text → pieces of up to **400 tokens** with **80 tokens of overlap**. Each piece remembers its pages. | `core/chunking.py` |
| 5 | Embed | Each chunk → a list of **384 numbers** (bge-small-en-v1.5), in batches of 64. | `providers/embeddings/bge_local.py` |
| 6 | Store | Vectors + text + `org_id`, `chatbot_id`, `document_id`, source name, pages → **Qdrant**. | `core/vectorstore.py` |
| 7 | Done | Status → **ready** (or **failed**, with a readable error). | `workers/ingest_tasks.py` |

Steps 3–6 are run in order by `core/ingestion.py`.

**Why in the background?** A 200-page PDF can take a while to embed on a CPU. An HTTP request should not wait that long: it would time out, and it would block the API for everyone else. So the API only *accepts* the job; the worker *does* it. This is what "chatbot **in minutes**" means on the CV: upload → background ingestion → status turns ready → chat.

### Path B — Chat (ask a question; must be fast, happens every message)

| # | Step | What happens | File |
|---|---|---|---|
| 1 | Request | A visitor types in the widget (or the admin in the dashboard playground). | `api/chat.py` |
| 2 | Authenticate | The widget sends the bot's **public key**, and the server looks up the org and bot from it. The dashboard sends a **Clerk JWT** (a signed login token). | `security/bot_key.py`, `security/clerk.py` |
| 3 | Rate limit | **Token bucket in Redis**: 20 requests per minute per key, bursts of 10. | `security/rate_limit.py` |
| 4 | Reserve quota | The **monthly plan cap** in Postgres: one message is reserved *before* the work and refunded if the answer fails. | `core/metering.py` |
| 5 | Follow-ups | A short follow-up ("and the price?") gets the previous question added before the search. | `core/chat.py` |
| 6 | Retrieve | Embed the question → Qdrant search for the **top 40**, filtered by `org_id` + `chatbot_id` → **rerank** with a cross-encoder → keep the **top 6**. | `core/retrieval.py`, `core/vectorstore.py`, `providers/rerank/bge_local.py` |
| 7 | Generate | Build the context with a header such as `[returns-policy.pdf p.12]` on each chunk, plus a grounded prompt, then call the LLM: **Gemini by default, Groq if Gemini fails**. | `core/generation.py`, `prompts/grounded_answer.txt`, `providers/llm/` |
| 8 | Stream | Tokens are sent to the browser as they arrive (**SSE**, Server-Sent Events). | `api/chat.py` |
| 9 | Save | The question, the answer, the citations and the timings are stored in Postgres. | `api/chat.py` |

**Why this order?** The cheapest checks come first. Rate limiting (step 3) comes *before* reserving quota (step 4), so a flood of requests is rejected before it can use up the customer's monthly messages.

### The two paths side by side

| | Ingestion | Chat |
|---|---|---|
| When | Once per document | Every message |
| Speed target | Minutes are fine | Seconds; first words in about a second |
| Runs in | Celery worker (background) | FastAPI (the request itself) |
| Heaviest step | Embedding every chunk | The LLM answer |
| Uses the embedder for | Documents (`embed_documents`) | One question (`embed_query`) |
| Writes to Qdrant? | Yes (upsert) | No (search only) |

## 2.8 The building blocks: what each one is and why it was chosen

| Part | What it is, in plain words | Its job in Multi-Mind | Why this one | Main alternative and why not |
|---|---|---|---|---|
| **FastAPI** | A Python web framework for building APIs | All HTTP endpoints: chat, upload, bots, billing, widget | Async (handles many waiting requests at once), type hints give automatic request validation and API docs, streams responses easily | **Flask**: no built-in async or validation. **Django**: big and full of features we don't need (we have a separate Next.js frontend) |
| **Postgres** | A relational (table-based) SQL database | Business data: orgs, users, chatbots, documents, conversations, messages, usage, subscriptions | Reliable, transactions, exact counting for metering, free | **MongoDB**: our data is relational (org → bots → documents), and metering needs safe transactions |
| **Neon** | A hosted Postgres with a free tier | The production database (planned) | Free, managed, no server to run | Self-hosting Postgres in production: more work |
| **Qdrant** | A vector database | Stores the chunk vectors and finds the nearest ones, filtered by tenant | Fast filtered search with payload indexes; free; runs in Docker (Topic 2) | pgvector, FAISS, Pinecone (Topic 2, section 3.11) |
| **Redis** | A very fast in-memory key-value store | Two jobs: (1) the **queue** for Celery jobs, (2) the **rate-limit** buckets | Fast, simple, does both | RabbitMQ for the queue: we already need Redis for rate limiting |
| **Celery** | A Python library for background jobs | Runs ingestion outside the web request, with retries | Mature, made for Python, retries built in | FastAPI `BackgroundTasks`: runs inside the web process, is lost if it restarts, no retries |
| **Next.js** | A React framework for web apps | The dashboard: bots, upload, playground, conversations, usage | Popular, good developer experience, free hosting on Vercel | Plain React: we would need to add routing and structure ourselves |
| **Clerk** | A hosted login service | Sign-up, login, organizations; gives a signed token (JWT) that the API verifies | Secure login is hard to build right (passwords, resets, sessions); free tier | Building login ourselves: risky and slow |
| **Stripe** | A payment platform | Subscriptions and checkout, in **TEST mode** (fake cards, no real money) | Industry standard; the full flow works with test cards | — |
| **Gemini / Groq** | LLM APIs | Write the answer. **Gemini (`gemini-2.0-flash`) is the default; Groq (`llama-3.3-70b-versatile`) is the automatic fallback** | Both have free tiers | Paid models (Claude, GPT) are ready behind the same factory, but not filled in yet |
| **bge-small-en-v1.5** | A small embedding model run on our machine | Text → 384 numbers | Free, local, small, good quality for its size (Topic 2) | OpenAI embeddings: paid, and the documents leave our server |
| **bge-reranker-base** | A cross-encoder reranking model | Reorders the top 40 and keeps the best 6 | Accurate and runs on CPU (Day 2) | `bge-reranker-v2-m3`: measured as much slower on CPU (Day 2) |
| **Provider factory** | Our own small layer of code | Chooses the LLM, embedder and reranker from the `.env` file | Swap a model by changing one line of config, no code change | Calling vendor SDKs directly from business code: hard to swap |
| **Docker** | Runs programs in isolated containers | Runs Postgres, Redis and Qdrant locally with one command | Same versions on every machine; easy reset | Installing each one natively on Windows: version drift, messy |

Two more you may be asked about, in one line each:

- **Alembic:** a tool that changes the database's table structure step by step, with version control (a "migration" is one such step).
- **pydantic-settings:** loads all configuration and secrets from the `.env` file in one place and checks their types at startup. No secret is ever written in the code.

## 2.9 Two databases: what lives in Postgres and what lives in Qdrant

| Postgres (business data) | Qdrant (search data) |
|---|---|
| organizations, users, plans | one collection called `chunks` |
| chatbots (name, settings, public key, **embedding model name and dimension**) | one **point** per chunk: id + vector (384 numbers) + payload |
| documents (filename, status, error, pages, chunk count) | payload: `org_id`, `chatbot_id`, `document_id`, `source`, `text`, `chunk_index`, `page_start`, `page_end` |
| conversations and messages (with citations, token counts, timing) | |
| usage records (messages used per month), subscriptions | |

**Why two databases?** They answer different kinds of questions:

- Postgres is best at **exact** questions: "which chatbots does org 42 own?", "add 1 to this month's message count, safely, even if 100 requests arrive at once". It has joins and transactions (a *transaction* is a group of changes that either all happen or none do).
- Qdrant is best at **"what is most similar?"**: "among millions of vectors, find the 40 nearest to this one, but only within org 42's bot 7". A normal SQL index cannot do that quickly.

**Why is the chunk text stored in Qdrant too, not only in Postgres?** So a search returns the text and its page numbers *directly*. Otherwise every chat message would need a second database query per chunk, 40 small queries per question (this is called the **N+1 query problem**: one query to get a list, then one more query for each item in it).

## 2.10 Docker in this project

**What Docker is:** a tool that packages a program with everything it needs into an **image**. Running an image gives a **container**: an isolated process with its own files and network. **Analogy:** the image is a recipe; the container is a meal cooked from it. Throw the meal away and the recipe is still there, and everyone who uses the recipe gets the same dish.

**docker-compose** is one YAML file that lists several containers, so one command (`docker compose up -d`) starts them all.

**What runs in Docker here (development):**

| Container | Image | Port on your machine |
|---|---|---|
| Postgres | `postgres:16-alpine` | **5433** (not the usual 5432; see the story below) |
| Redis | `redis:7-alpine` | 6379 |
| Qdrant | `qdrant/qdrant:v1.12.4` | 6333 (REST API + dashboard), 6334 (gRPC) |

- The **FastAPI app and the Celery worker run directly on the host**, not in Docker, during development. Code changes reload faster and debugging is easier.
- Data survives restarts because it is kept in **named volumes** (storage that lives outside the container).
- Each container has a **healthcheck**, so `docker compose up --wait` blocks until the databases really accept connections.
- **Production plan:** Postgres on **Neon**, and the app containerized in Phase 7. That phase is **not done yet**. Today it runs locally.

**A good debugging story (port 5433):** a Postgres service installed directly on Windows was already using port 5432. Windows let a second program bind to the same port **without an error**, so connections quietly went to the *wrong* database. The fix was to map the container to host port 5433. Lesson: some conflicts fail silently, so check which server you are really connected to.

## 2.11 What `main.py` does (the app's front door)

`main.py` creates the FastAPI app, prepares the long-lived clients when the app starts, closes them when it stops, sets the CORS rules and connects all the routes. Without it there is no server. What to know:

- **Startup and shutdown (`lifespan`).** FastAPI's *lifespan* is the place for code that runs **once at startup** and **once at shutdown**. The embedder and the Qdrant client are created there, once.
- **The Qdrant client is created once, not per request.** It holds a *connection pool* (a set of open network connections that are reused). Creating one per chat message would open and throw away connections every time, and under heavy traffic the machine runs out of them.
- **The client does not connect at startup.** It only connects on the first search. So if Qdrant is down, the API still starts and `/health` still answers. A *load balancer* (a server that spreads traffic over several copies of the app) uses `/health` to decide whether an instance is alive, so a problem in Qdrant must not make the whole app look dead.
- **The vector size comes from the live embedder** (384), not from a hard-coded number. Swap the embedder and the vector store follows.
- **The web process never creates the Qdrant collection.** The ingestion worker does that before its first write. The web API only reads.
- **Closing is "best effort".** If one close fails at shutdown, it is logged and the rest still close, so a shutdown error never hides the real reason for the shutdown.
- **CORS (Cross-Origin Resource Sharing)** is the browser rule that decides whether a page on one website may call an API on another. The widget runs on customers' websites, which we don't know in advance, so every website is allowed. **This is safe only because every credential travels in a header (the bot key or the login token), never in a cookie**: a hostile website cannot make the browser attach a credential it does not already have. If cookie login is ever added, the list must become explicit the same day.
- **Routes.** A *router* is a group of related endpoints in its own file under `app/api/`. `/health` has no login on purpose, because uptime checkers and load balancers cannot log in. The Stripe webhook is the only write endpoint without a login; it is proven genuine by **verifying Stripe's signature** before anything else happens (Day 5).

## 2.12 Your CV lines, one bold word at a time

You must be able to explain **every** bold word in **one sentence**. Today's keywords are marked ★ and get full depth in Parts 2–4. The others get one sentence now and full depth later.

### Line 1

| Keyword | One sentence | Where / when |
|---|---|---|
| ★ **multi-tenant** | Many organizations share one system, and each one can see only its own data, because every row and every vector is tagged with its org and every search is filtered by it. | 2.6 · Day 4 |
| ★ **RAG** | The model answers from the customer's documents, which we search at question time and put into the prompt; the model is never retrained. | 2.3 |
| **SaaS** | Customers sign up, choose a plan and use it in the browser; we host and run everything. | 2.5 |
| **in minutes** | Upload → background ingestion (extract, chunk, embed, store) → status turns ready → the bot can answer. | 2.7 · Day 2 |
| **single script tag** | One `<script>` line on the customer's site adds a chat bubble that opens our chat page in an iframe (a small window showing another page), so the site's CSS cannot break it. | Day 5 |
| **answering only from uploaded sources** | The prompt says "answer only from this context", there is a fixed refusal sentence for missing answers, and if no chunks are found the LLM is not called at all. | Day 2 |
| ★ **page-level citations** | The page number is kept from PDF extraction, through chunking, into Qdrant and into a header like `[file.pdf p.12]` that the model copies. | Part 4 · Day 2 |

### Line 2

| Keyword | One sentence | Where / when |
|---|---|---|
| **FastAPI** | The async Python API framework that serves every endpoint and streams the answers. | 2.8 · Day 3 |
| **Celery + Redis** | Celery runs ingestion in a background worker; Redis is its queue and also stores the rate-limit buckets. | 2.8 · Day 4 |
| **Postgres** | The relational database for orgs, bots, documents, conversations, usage and subscriptions. | 2.9 |
| ★ **Qdrant** | The vector database that stores chunk vectors and finds the nearest ones, filtered by org and bot. | Part 3 |
| **Clerk** | Hosted login; the API verifies the signed token (JWT) Clerk gives each user. | Day 4 |
| **Next.js** | The React dashboard where admins create bots, upload documents and test chat. | Day 5 |
| **token-streaming** | The answer is sent word by word as the LLM produces it, using Server-Sent Events, so the user sees text within about a second. | Day 3 |
| **Groq/Gemini** | The LLMs: **Gemini is the default and Groq is the automatic fallback** when Gemini fails. Say them in that order. | Day 3 |
| ★ **bge-small-en-v1.5 embeddings** | A small, free, local model that turns text into 384 numbers, so that text with similar meaning gets nearby vectors. | Part 3 |
| **bge-reranker cross-encoder** | A model that reads the question and a chunk *together* and scores how well the chunk answers it; we use `bge-reranker-base`. | Day 2 |
| **swappable provider factory** | The LLM, embedder and reranker each sit behind a small interface, and one function picks the real one from `.env`, so swapping a model is a config change. | Day 3 |

### Line 3

| Keyword | One sentence | Where / when |
|---|---|---|
| **two-stage retrieval** | Search wide and cheap first (top 40 by vector similarity), then rank carefully with a slower, more accurate model (keep 6). | Day 2 |
| **top-40 → top-6** | 40 candidates so the right chunk is very likely somewhere in the list; 6 so the prompt stays small, focused and cheap. | Day 2 |
| **194 passing tests** | The automated tests: isolation, chat, limits, rate limit, bot key, widget, billing. | Day 4 |
| **adversarial cross-org isolation** | Tests that *attack* the system (a forged bot ID, a forged org ID, an empty scope, a delete aimed at another org's document) and check that nothing leaks. | Day 4 |

> **Honest note on "194 passing tests"** (checked on 2026-11-23): **175 tests pass** on this machine, and `test_stripe_provider.py` cannot run because the `stripe` package is not installed in `.venv` (it is listed in `pyproject.toml`). Install the dependencies and run `pytest` before the interview, then quote the number you actually see.

### Line 4

| Keyword | One sentence | Where / when |
|---|---|---|
| **per-org metering** | Each organization's messages are counted per month in Postgres: reserve one before the answer, refund it if the answer fails. | Day 5 |
| **100/2K/10K caps** | Free, Pro and Business plans allow 100, 2,000 and 10,000 messages a month. | Day 5 |
| **token-bucket rate limiting, 20 req/min per key** | Each widget key has a bucket that refills at 20 tokens per minute and holds up to 10; each request takes one token, and an empty bucket means "try again later". | Day 5 |

## 2.13 Your pitches

### The 30-second pitch

> "Multi-Mind is a multi-tenant RAG SaaS. A company signs up, uploads its own documents, like PDFs and Word files, and within minutes it gets a support chatbot that it can add to its website with a single script tag. The bot answers only from those documents and cites the file and page for each answer. I built the backend in FastAPI, with Celery and Redis for background ingestion, Postgres for business data and Qdrant for vector search. Every search is filtered by organization, so one customer can never see another customer's data."

### The 2-minute pitch

> "Multi-Mind is a multi-tenant RAG SaaS, similar in idea to Chatbase. The problem it solves: a general LLM doesn't know a company's private documents, and when it doesn't know, it can make things up. So a company signs up, uploads its documents, and gets a chatbot that answers only from them, with page-level citations, and it can embed that bot on any website with one script tag.
>
> The system has two paths. The **ingestion path** runs in the background with Celery and Redis: we extract the text page by page, cut it into chunks of about 400 tokens with overlap, turn each chunk into a 384-number vector with the bge-small embedding model, and store it in Qdrant, tagged with the organization and the chatbot. The **chat path** has to be fast: we embed the question, search Qdrant for the 40 nearest chunks, always filtered by organization and chatbot, rerank them with a cross-encoder and keep the best 6, then stream a grounded answer from Gemini, with Groq as a fallback, using Server-Sent Events.
>
> Three decisions I'm proud of. First, **isolation**: all tenants share one Qdrant collection, but the search function cannot be called without both IDs, and I wrote adversarial tests for it before writing the feature. Second, a **provider factory**: the LLM, the embedder and the reranker are swappable with one line in the config. Third, **metering and limits**: plan caps in Postgres, counted safely under concurrency, and a token-bucket rate limiter in Redis.
>
> It runs locally with Docker. Stripe billing works in test mode, and deployment is the next phase."

**Tips for saying it:** slow down at the numbers (400, 384, 40, 6). Stop after each paragraph. If the interviewer interrupts, that is good: they are interested. Answer, then offer: *"Shall I continue with the chat path?"*

---

# PART 3 — Topic 2: Embeddings and vector search (CORE)

## 3.1 The problem embeddings solve

A StepUp customer types: **"Can I get my money back?"** The policy document says: **"Refund policy: items can be returned within 30 days for a full refund."**

A **keyword search** looks for the same words. "money", "back" and "get" do not appear in the policy sentence, so keyword search may miss it. But a human sees at once that both are about the same thing.

We need a search based on **meaning**, not on matching words. That is **semantic search**, and embeddings make it possible.

## 3.2 What an embedding is

An **embedding** is a **list of numbers that represents the meaning of a piece of text**. The list is also called a **vector**. bge-small-en-v1.5 turns any text into **384 numbers**.

Texts with **similar meaning get vectors that are close together**. Texts with different meaning get vectors that are far apart.

**Analogy: GPS coordinates for ideas.** Imagine a map where every sentence gets a location. "Can I get my money back?" and "Refund policy…" are placed in the same neighbourhood. "Our office is in Mumbai" is placed far away. A map has 2 coordinates (latitude, longitude); our map of meaning has 384.

Two things people get wrong:

- **One single number means nothing on its own.** You cannot say "number 17 is the topic of money". The meaning is spread across all 384 numbers together.
- **Vectors from different models live on different maps.** You cannot compare a bge-small vector with an OpenAI vector, even if the lengths were the same.

## 3.3 How the model produces an embedding

1. **Tokenize:** split the text into tokens (pieces of words, Topic 3) and turn each into an ID number.
2. **Encode:** a **transformer encoder** (a BERT-style neural network) reads all the tokens together and produces one vector per token. Each vector now carries the meaning of its token *in context*.
3. **Pool:** combine the token vectors into **one** vector for the whole text. BGE models use the vector of the special `[CLS]` token, which is placed at the start of every input for exactly this purpose.
4. **Normalize:** scale the vector so that its length is exactly 1 (section 3.5 explains why).

**How the model learned this — contrastive learning:** during training the model sees pairs, such as a question and a passage that answers it. Training **pulls** matching pairs closer together in the vector space and **pushes** non-matching ones apart. After millions of pairs, "closeness" in the space has come to mean "relevance".

## 3.4 Dimension: what 384 means and what it trades off

The **dimension** is the length of the vector: 384 for bge-small.

| More dimensions (e.g. 1,024 or 3,072) | Fewer dimensions (e.g. 384) |
|---|---|
| Can store finer differences in meaning | Stores less detail |
| More storage, more memory, slower comparisons | Smaller and faster |
| Usually a bigger, slower model | Usually a small, fast model |

**Storage maths, useful in interviews:**

- One number is a 32-bit float = **4 bytes**.
- One bge-small vector = 384 × 4 = **1,536 bytes ≈ 1.5 KB**.
- 1 million chunks ≈ 1.5 GB of raw vectors (the index adds more on top).
- An OpenAI `text-embedding-3-small` vector has 1,536 numbers = about 6 KB, **4 times larger**.

## 3.5 Measuring "close": dot product, cosine similarity, Euclidean distance

Let **A** and **B** be two vectors with *d* numbers each.

**Dot product:** multiply the matching numbers and add them up. `A · B = a1×b1 + a2×b2 + … + ad×bd`

**Length (norm):** `||A|| = √(a1² + a2² + … + ad²)`

**Cosine similarity:** the cosine of the angle between the two vectors. `cos(A, B) = (A · B) / (||A|| × ||B||)`

- **1** = pointing the same way (same meaning)
- **0** = at right angles (unrelated)
- **−1** = opposite directions

**Euclidean distance:** the straight-line distance between the two points. `dist(A, B) = √((a1−b1)² + … + (ad−bd)²)`. Smaller means closer.

### Worked example (do it by hand once)

A = [1, 2, 2] and B = [2, 1, 2]

- Dot product: 1×2 + 2×1 + 2×2 = 2 + 2 + 4 = **8**
- ||A|| = √(1 + 4 + 4) = √9 = **3**; ||B|| = √(4 + 1 + 4) = √9 = **3**
- Cosine = 8 / (3 × 3) = 8/9 ≈ **0.89**, so they are very similar.

### Why cosine for text

Cosine looks only at the **direction** of the vector, not its **length**. For text, the direction carries the meaning. The length can change for other reasons, for example how long the text is. A short sentence and a long paragraph about refunds should still match.

### Why normalizing makes everything simpler

If every vector has length 1 (`||A|| = ||B|| = 1`), the cosine formula becomes:

`cos(A, B) = (A · B) / (1 × 1) = A · B`

**Cosine is then simply the dot product**, which is cheaper: no square roots, no division. Even Euclidean distance gives the same ranking, because for unit vectors `||A − B||² = 2 − 2·cos(A, B)`.

**In our code:**

- The embedder **normalizes every vector** (`normalize_embeddings=True`).
- The Qdrant collection is still created with **`Distance.COSINE`**. The reason: if a future embedder does **not** normalize its vectors, cosine still gives the right ranking. With a plain dot product, longer vectors would win unfairly, and nothing would show an error; the ranking would just get quietly worse.

## 3.6 Why bge-small-en-v1.5 (★ CV keyword)

**What it is:** an open-source English embedding model from **BAAI** (the Beijing Academy of Artificial Intelligence). "bge" = BAAI General Embedding, "small" = the size, "en" = English, "v1.5" = the version.

| Reason | Detail |
|---|---|
| **Free** | Open weights (MIT licence). No cost per call. |
| **Local** | Runs on our own CPU. **Customer documents never leave our server**, which is a real selling point for companies with private documents. No API rate limits, and it works offline. |
| **Small** | About 33 million parameters, **~130 MB** of weights. Downloaded once to the HuggingFace cache. Fast enough on a CPU; fits on a free cloud server. |
| **384 dimensions** | A small index and fast search (section 3.4). |
| **Good enough** | It scores well for its size on **MTEB** (the Massive Text Embedding Benchmark, a public leaderboard that tests embedding models on many search tasks). In this project the quality limit is set more by chunking than by the model. |

**What you give up (say these honestly):**

- **English only.** A Hindi or German document will not be searched well.
- **512-token limit.** Text beyond 512 tokens is **cut off silently** (Topic 3).
- **Lower quality than large models** such as OpenAI `text-embedding-3-large` or `bge-large`.
- **CPU embedding is slower** than a paid API for very large uploads.

**The alternatives you should know:**

| Model | Dimension | Pros | Cons |
|---|---|---|---|
| **bge-small-en-v1.5** (ours) | 384 | Free, local, small, fast | English only, 512 tokens |
| bge-base-en-v1.5 / bge-large-en-v1.5 | 768 / 1,024 | Better quality, still free and local | Bigger and slower on CPU |
| BGE-M3 | 1,024 | Multilingual, long inputs | Much larger, slow on CPU |
| all-MiniLM-L6-v2 | 384 | Very small and fast | Older and weaker for search |
| OpenAI text-embedding-3-small / -large | 1,536 / 3,072 | High quality, no machine to run | Paid per call, documents leave our server, needs the network |

**Because of the provider factory**, switching to OpenAI embeddings is a config change (`EMBEDDING_PROVIDER=openai`) plus a re-embed (section 3.8).

## 3.7 Queries and documents are embedded differently (asymmetric embedding)

bge is an **asymmetric** model: it was trained with an instruction added in front of **queries**, and nothing added to **passages**. The query instruction is:

> *"Represent this sentence for searching relevant passages: "*

- **At ingestion:** chunks are embedded as they are (`embed_documents`).
- **At chat time:** the question gets the prefix first (`embed_query`).

**Why it matters:** if you embed the query without the prefix, nothing crashes. The vector just lands in a slightly wrong place, and search quality drops, especially for short questions, which are what real users type. There is no error, so the bug is hard to find.

**That is why the embedder interface has two methods, `embed_documents` and `embed_query`, instead of one.** A **symmetric** model (like OpenAI's, which embeds both sides the same way) just uses the same code in both; an asymmetric one cannot get it wrong.

## 3.8 What happens if you change the embedding model?

1. **Old and new vectors cannot be compared.** Each model learned its own map. The new model's vector for "refund" points somewhere unrelated to the old model's vector.
2. If the **dimension is different** (384 vs 1,536), Qdrant **rejects** the new vectors. That is the *good* case: it fails loudly.
3. If the **dimension is the same**, Qdrant accepts them and the search returns **nonsense, with no error**. That is the dangerous case.
4. So **every document must be re-embedded**, into a **new collection**, before the new model is used for questions.

**How the project protects itself:**

- The `chatbots` table stores **`embedding_model` and `dimension`** for each bot.
- When the model loads, its real dimension is checked against the expected 384. A mismatch raises an error at once.
- Before ingestion writes anything, `ensure_collection()` (called from `core/ingestion.py`) checks the existing collection's vector size and raises **`CollectionMismatchError`** if it differs. It never "auto-fixes" it.
- **`scripts/reembed.py`** re-embeds a chatbot's (or an org's) documents into a new collection, as one command.

## 3.9 What a vector database is, and Qdrant's vocabulary

**A vector database** stores vectors and answers one question very fast: **"which stored vectors are nearest to this one?"**, usually with extra conditions ("only org 42's").

Why not a Python list, or a normal SQL table?

- A Python list (numpy array) lives in memory: it is lost on restart, it cannot be shared by several processes, and it has no filters.
- A normal SQL index (a B-tree) is built for exact matches and ranges ("price < 100"). It cannot answer "nearest in 384-dimensional space".

**Qdrant words to know:**

| Word | Meaning | In Multi-Mind |
|---|---|---|
| **Collection** | A named set of points that all have the same vector size and distance type | One collection, `chunks`, for **all** tenants; 384 dims, cosine |
| **Point** | One stored item: an ID + a vector + a payload | One chunk |
| **Payload** | Extra JSON data stored with the point | `org_id`, `chatbot_id`, `document_id`, `source`, `text`, `chunk_index`, `page_start`, `page_end` |
| **Payload index** | An index on a payload field, so filters on it are fast | Keyword indexes on `org_id`, `chatbot_id`, `document_id` |
| **Filter** | Conditions a point must meet to be returned | `must`: org_id = X **AND** chatbot_id = Y |
| **Upsert** | Insert the point, or overwrite it if the ID already exists | How ingestion writes chunks |
| **HNSW** | The index that makes nearest-neighbour search fast | Qdrant's default; we keep its default settings |

## 3.10 HNSW: how the search is fast (and why it is "approximate")

**The problem:** comparing the question with **every** stored vector is called **brute force** (or a "full scan"). The cost is N × d multiplications: N vectors, d = 384 numbers each. That is fine for 10,000 chunks, but with 10 million chunks every question gets slower as the product grows. That is the worst way to scale.

**HNSW = Hierarchical Navigable Small World.** It is a **graph**: each vector is a node, linked to some of its nearest neighbours. The graph has **layers**: a few nodes in the top layer with long links, and more nodes with shorter links in each lower layer.

**Analogy: driving to a house in a new country.** You take the motorway to the right region (top layer: few stops, big jumps), then main roads (middle layers), then small streets (bottom layer) to the exact house. A few hops instead of visiting every house.

**How a search works:**

1. Start at an entry node in the top layer.
2. Jump to whichever neighbour is **closer to the query**. Repeat until no neighbour is closer.
3. Go down one layer and repeat with the shorter links.
4. In the bottom layer, keep a list of the best candidates and return the top *k*.

**Cost:** roughly **log N** steps instead of N. (log N grows very slowly: going from 1 million to 1 billion vectors adds only a few hops.)

**The important word is "approximate."** HNSW can occasionally **miss** a true nearest neighbour, because the greedy walk can stop at a point that only looks like the best. That is the trade: a tiny loss of accuracy for a huge gain in speed. Search that may miss a few true neighbours is called **ANN, approximate nearest neighbour** search.

**Why our design handles this well:** we take a **wide** first stage (**top 40**) and then rerank. A chunk that HNSW ranked 3rd instead of 1st is still inside the 40, and the reranker puts it back on top. A chunk must fall **out of the top 40** to be lost.

**The knobs (know the names; Day 1 does not go deeper):**

| Knob | What it controls | Effect |
|---|---|---|
| `m` | Links per node | Higher = better recall, more memory |
| `ef_construct` | Candidates considered while building | Higher = better graph, slower ingestion |
| `ef` | Candidates considered at search time | Higher = better recall, slower search. The **live dial**: no rebuild needed |

We use Qdrant's defaults (`m = 16`, `ef_construct = 100`).

**HNSW and filters:** the graph is built over **all** tenants' vectors. If we searched first and filtered afterwards, a small tenant (1% of the data) would get mostly other tenants' points from the walk, which are then thrown away, so the results would be few or poor. With a **payload index** on `org_id` and `chatbot_id`, Qdrant uses the filter *during* the search. **This is why the payload indexes exist.**

## 3.11 Why Qdrant (★ CV keyword) and not the others

| Option | What it is | Why not for Multi-Mind |
|---|---|---|
| **Qdrant** (ours) | Open-source vector database (written in Rust), runs in Docker or in Qdrant Cloud (free tier) | — **Chosen:** fast **filtered** search with payload indexes, which is exactly what multi-tenancy needs; a real server that keeps data across restarts; free; clean Python client; open source, so no lock-in. |
| **pgvector** | A Postgres extension that adds vector columns | Tempting: one less service, since we already run Postgres. But filtered vector search is Qdrant's core strength. With pgvector, an HNSW index plus a `WHERE org_id = …` filter can return **fewer results than asked for**, because the filter is applied after the index walk. Newer versions added workarounds, but our isolation and recall depend on exactly this feature. Also, vector search load would compete with the business database. |
| **FAISS** | A library from Meta for fast vector search, inside your Python process | It is a **library, not a database**: no server, no saving to disk by itself, no built-in payload filtering, no sharing between the API and the worker processes. Great for research and offline jobs. |
| **Pinecone** | A fully managed, closed-source cloud vector database | Paid beyond a small free tier, vendor lock-in, and the data lives in a third-party cloud. Our goal was a free stack that is easy to self-host. |
| **Chroma** | A simple, open-source vector store | Very easy for prototypes. Qdrant has the more mature filtering and production story. |
| **Weaviate / Milvus** | Other full vector databases | Capable, but heavier to run; Qdrant was simpler for this size. |

**Ready-made spoken answer shape:** *"I needed filtered search, because every query must be limited to one org and one chatbot. Qdrant is built for that with payload indexes, it's free and open source, and it runs in Docker locally. pgvector was the closest alternative, since we already use Postgres, but filtered approximate search there can return fewer results than requested, and I didn't want vector search load on my main database. FAISS is a library, not a server, and Pinecone is paid and closed."*

**Why one collection for all tenants (short version; full story on Day 4):** a collection has its own HNSW graph and files. One per customer means thousands of graphs, and creating a collection on every sign-up. With payload filters, a new customer is just new points with a new `org_id`. The cost: isolation is now **our code's job**, which is why the filter is mandatory and tested.

## 3.12 Inside the embedder and the vector store (key ideas, no code)

**The embedder file (`providers/embeddings/bge_local.py`)** is the only place that loads and runs bge-small. Everything else asks for embeddings through the provider interface (Day 3).

- **Its fixed facts:** model `BAAI/bge-small-en-v1.5`, 384 dimensions, 512-token limit (shared with the chunker so chunks are sized below it), the query prefix, and an internal batch of 32 texts per pass through the model. Don't confuse 32 with **64**, the ingestion batch (how many chunks are embedded and stored together, Day 2).
- **Two public methods:** one embeds document chunks, one embeds a question (with the prefix). The output order always equals the input order, so ingestion can pair each vector with its chunk by position.
- **Empty text is refused.** An empty or whitespace chunk would give a near-zero vector that matches everything weakly and pollutes every search. If one arrives, it is a chunker bug.
- **Every vector is normalized** to length 1, so cosine equals the dot product (section 3.5). The numbers are converted to plain Python numbers because numpy's format cannot be sent as JSON.
- **The heavy work runs on a separate thread.** FastAPI runs on an *event loop*: one thread that switches between many waiting requests. Embedding is heavy CPU work; run directly on the loop, it would freeze every other request until it finished. So it is handed to a worker thread and the loop keeps serving others (Day 4 explains async fully).
- **Lazy, safe loading.** The model loads on first use or at startup warm-up, not when the file is imported, because loading it pulls in PyTorch (about 1 GB of memory). A lock makes sure that 10 requests arriving before the model is ready load **one** copy, not 10. The check is done again inside the lock, because another request may have finished loading while this one waited. This pattern is called **double-checked locking**.
- **A loud dimension check.** After loading, the model's real dimension is compared with 384. A mismatch stops everything, because writing 768-number vectors into a 384 collection would be a corruption found only days later.

**The vector store file (`core/vectorstore.py`)** is the only file that talks to Qdrant. Everything above it uses the project's own types, so replacing Qdrant later would change only this file.

- **Creating the collection:** size 384 (taken from the live embedder), distance **cosine**, and **keyword payload indexes** on `org_id`, `chatbot_id` and `document_id`. A *keyword index* is an exact-match index for text values.
- **The search function requires `org_id` and `chatbot_id`** as named arguments with no default value. Python refuses a call that leaves them out, so **an unfiltered search cannot be written by accident**. There is no "filter" option a caller could leave empty; the function builds the filter itself.
- **The filter is `must` = AND:** org ID matches **and** chatbot ID matches (and the document ID too, when one is given).
- **Empty IDs are an error, not "no results".** An empty org ID would not bypass the filter; it would match nothing and return an empty list, which looks exactly like "no relevant documents". Raising an error turns a silent wrong answer into a visible bug.
- **It asks Qdrant for the payload but not the vectors.** We need the text and the pages, not the 384 numbers (about 1.5 KB per point we would never use).
- **It converts Qdrant's result into the project's own type** (`SearchHit`), so no other file depends on the Qdrant library.

## 3.13 Gotchas for Topic 2 (things interviewers like to probe)

1. Mixing vectors from two models in one collection → meaningless results, no error.
2. Forgetting the query prefix → quietly worse recall.
3. Comparing vectors that are not normalized with a dot product → longer texts win unfairly.
4. Filtering without a payload index → slow, and poor results for small tenants.
5. Expecting HNSW to be exact → it is approximate by design.
6. Comparing similarity scores **across models or collections** → scores are only meaningful for **ordering** within one search.
7. Dense (embedding) search misses **exact codes and names**, like "SKU-4471" or an error code. **Hybrid search** (embeddings + keyword search such as BM25) fixes this. It is **not built yet**, and you should say so.

---

# PART 4 — Topic 3: Tokens and chunking (CORE)

## 4.1 Why we cut documents into chunks

A **chunk** is a small piece of a document that is embedded and searched on its own. There are four reasons to chunk:

1. **The embedder has a hard limit: 512 tokens.** Anything longer is **cut off silently**. No error, no warning. The text after token 512 is simply not in the vector.
2. **One vector for a whole document averages away the meaning.** A 200-page handbook about returns, shipping, sizes and careers as a single vector is "about everything", so it matches nothing well.
3. **The LLM needs small, focused context.** We send only 6 chunks. Small chunks let us send the exact relevant parts. That is cheaper and faster, and it adds less noise.
4. **Citations need precision.** A small chunk knows its exact page, or pages. A whole document only knows "somewhere in these 200 pages".

**Analogy: index cards.** You cut a long lecture transcript into index cards so you can find one fact quickly. Cut at topic changes and every card makes sense. Cut every 500 letters and half the cards start in the middle of a word.

## 4.2 Tokens: what the model really counts

A **token** is the unit a language model reads. It is **not** a word and **not** a letter. It is a **subword**: a common word is one token, and a rare word is broken into smaller known pieces.

- bge-small uses a **WordPiece** tokenizer with a vocabulary of about **30,000** pieces (30,522). A piece that continues a word is written with `##`.
- Example *(illustrative; the real split depends on the vocabulary)*: "refund" → `refund` (1 token); "unreturnable" → `un`, `##return`, `##able` (3 tokens).
- Every input is wrapped in two **special tokens**: `[CLS]` at the start and `[SEP]` at the end. **They use 2 of the 512 slots.** Our token counter adds them.

**Why subwords?** A vocabulary of whole words would be huge and would still meet unknown words. Single characters would make the sequences very long. Subwords sit in between: a fixed-size vocabulary that can still spell any word.

**Rule of thumb: 1 token ≈ 4 characters of English prose** (about ¾ of a word). This is a **prose** rule only. Code, URLs, IDs like `a7f3-99c1`, and non-English text break into **many more** tokens, so a character-based estimate under-counts exactly the documents that are most likely to overflow.

**Why count with the embedding model's own tokenizer?** Every limit is in **that model's** tokens. `tiktoken` (OpenAI's tokenizer) is a different vocabulary; using it to size text for bge is measuring with someone else's ruler. In the project:

- `estimate_tokens(text) = max(1, len(text) // 4)` is a rough estimate, **used only in tests**.
- **Real ingestion passes `embedder.count_tokens`**, bge's own tokenizer, to the chunker.
- The tokenizer is a small vocabulary file (a few hundred KB), so it is loaded **without** the 130 MB model. Counting needs no PyTorch.

## 4.3 The numbers: 400 / 80 / 48 / 512

| Number | Name in code | Meaning |
|---|---|---|
| **512** | `MAX_SEQUENCE_TOKENS` | The embedder's hard limit (including `[CLS]` and `[SEP]`) |
| **400** | `DEFAULT_MAX_TOKENS` | Target maximum chunk size |
| **80** | `DEFAULT_OVERLAP_TOKENS` | Up to 80 tokens repeated from the end of one chunk at the start of the next (20% of 400) |
| **48** | `MIN_CHUNK_TOKENS` | A last chunk smaller than this is a "runt" and is merged into the chunk before it |
| **112** | 512 − 400 | Headroom: room for merging a runt (up to 400 + 47 = 447 tokens) and for any counting error |

**A story worth telling:** the original plan (`PLAN.md`) said "about 600 tokens, 15% overlap". While building, I checked the embedding model and saw its **hard limit is 512 tokens, with silent truncation**. A 600-token chunk would lose its last part without any error. So I chose **400 tokens with 80 overlap**, leaving headroom below 512. In the interview, **say the code's numbers: 400 and 80.**

## 4.4 Chunk size: too big vs too small

| | Too big (e.g. 1,500 tokens) | Too small (e.g. 50 tokens) | Ours: 400 |
|---|---|---|---|
| Embedder limit | **Truncated** at 512, silently | Fine | Fits, with headroom |
| Meaning of the vector | Mixed topics, blurred | Very focused, but missing context | One topic plus its context |
| Search | Matches many questions weakly | A fact may be split from its subject ("It costs ₹500." What does?) | Good balance |
| Prompt (6 chunks) | Huge: costly, noisy | Too little information | About 2,400 tokens: fits the 3,000-token context limit |
| Citations | Page range too wide | Precise | Usually 1–2 pages |
| Number of vectors | Few | Very many (bigger index) | Moderate |

**The honest answer to "how did you choose 400?":** *"From the constraints: under the embedder's 512-token limit with headroom, big enough to hold a fact with its context, and 6 of them fit our context budget. The right way to tune it is with an evaluation set, which I haven't built yet. That's on my list."*

## 4.5 Overlap: why, how much, what it costs

**The problem:** a cut can fall in the middle of an idea.

> Chunk 1 ends: "...Items bought during the sale" Chunk 2 starts: "can be returned within 14 days only."

Neither chunk contains the full rule, so a search for "return sale items" may find neither, and the LLM never sees the complete sentence.

**Overlap** repeats the end of one chunk at the start of the next. With overlap, chunk 2 starts with "...Items bought during the sale can be returned within 14 days only.", so the fact is whole in at least one chunk.

**Analogy:** each index card repeats the last line of the previous card.

**How it works in our code:** the overlap is **whole segments** (paragraphs, sentences or smaller pieces) taken from the end of the previous chunk, **adding up to at most 80 tokens**. It is never a cut in the middle of a sentence, and it is never the whole previous chunk (section 4.8 explains why).

**The cost, with maths:**

The number of chunks is about `n ≈ (T − V) / (C − V)`, where:

- **T** = total tokens in the document
- **C** = chunk size (400)
- **V** = overlap (80)

Example: T = 100,000 tokens.

- No overlap: 100,000 / 400 = **250 chunks**
- 80 overlap: (100,000 − 80) / (400 − 80) ≈ 99,920 / 320 ≈ **312 chunks**

So 80 tokens of overlap costs **about 25% more vectors** (more storage, more embedding time). That is the price of the insurance. If the overlap gets close to the chunk size, the denominator gets close to 0 and the number of chunks explodes. **That is why overlap stays around 20%, not 50%.** (In the code, overlap ≥ chunk size is rejected with an error, because the chunker would never move forward.)

## 4.6 Recursive splitting: cut where the author already cut

Instead of cutting every N tokens, the chunker cuts at the **best natural boundary first**, and only uses a worse boundary when it must:

| Level | Separator | Meaning |
|---|---|---|
| 1 | blank line (`\n\n`) | paragraph, the best cut |
| 2 | new line (`\n`) | line |
| 3 | after `.`, `!` or `?` followed by space | sentence |
| 4 | after `;` or `:` followed by space | clause |
| 5 | any space | word |
| last resort | none | cut by length (e.g. a long code or base64 blob with no spaces) |

**The algorithm (`_split_recursive`):**

1. If the text **fits** (≤ 400 tokens), keep it as one piece. Stop.
2. If every separator has been tried, **cut by length**.
3. Split on the current separator (start with paragraphs).
4. If that separator does not appear, try the **next** level on the same text.
5. Otherwise, run the same procedure on **each part**, using the next level down.

**Example:** a page with 3 paragraphs of 150, 600 and 200 tokens.

- Whole page = 950 tokens → too big → split on paragraphs.
- Paragraph 1 (150) fits ✓. Paragraph 3 (200) fits ✓.
- Paragraph 2 (600) is too big → split on lines → no line breaks inside → split on sentences → each sentence fits ✓.

Result: most cuts land on **paragraph** boundaries, and mid-word cuts almost never happen.

**Then packing (`_pack`):** the small pieces (called segments) are joined back together **in document order** into chunks, **greedily**: keep adding the next piece until the next one would go over 400. Then close the chunk, carry the overlap tail into a new chunk, and continue. ("Greedy" means it takes the best step now without planning ahead. Here it keeps the original reading order, which is what keeps each chunk coherent.)

## 4.7 The small last chunk (runt merging)

Documents rarely divide evenly, so the last chunk is often a small fragment like *"...and that concludes section 4."* It answers nothing, but it still takes **one of the 40 candidate places** in every search.

**Rule:** if the **final** chunk has fewer than **48 tokens**, it is **merged into the chunk before it**. The result may be slightly over 400 (at most 447), which is fine, because it is still well under 512. That is what the headroom is for.

Only the **last** chunk is merged. A tiny chunk anywhere else would mean a bug in the splitting, and hiding it would make the bug harder to see.

## 4.8 Two infinite-loop traps in the code (great interview detail)

1. **Overlap ≥ chunk size.** The carried tail would be as large as a chunk, so the chunker never moves forward. → Checked at the start: `ValueError`.
2. **The overlap tail swallowing the whole chunk.** If the tail could be *all* the segments of the previous chunk, the next chunk would start full and never move on. → `_overlap_tail` walks back over `segments[1:]`: it **never takes the first segment**, so at least one segment is always left behind.

## 4.9 Page numbers: where page-level citations begin (★ CV keyword, first half)

This is the **first half** of the citation story. It is about how the page number **survives** from the PDF to Qdrant. (The second half, how the model **writes** the citation, is Day 2.)

**Step 1 — Extraction (`core/extraction.py`).** A PDF is read with **pypdf**, **one `TextBlock` per page** (a *TextBlock* is just "some text + the page it came from"), numbered **from 1**, the number a reader sees.

- **.docx, .txt and .md have `page=None`.** Word files have no fixed pages (the page breaks depend on how the file is displayed), so we don't invent one. The citation then honestly shows only the file name.

**Step 2 — Chunking.** All pages are chunked **as one continuous stream**, not page by page. Every segment remembers its page. If chunking were done page by page, every page break would force a cut, and page breaks are a very likely place for a sentence to continue.

**Step 3 — A chunk that crosses pages.** When a chunk is created, it collects the pages of all its pieces and records the **smallest as `page_start`** and the **largest as `page_end`**. So a chunk built from the end of page 12 and the start of page 13 has `page_start=12` and `page_end=13`.

**Step 4 — Stored in Qdrant.** `page_start` and `page_end` go into each point's **payload**, next to `source` (the file name) and `text`.

**Step 5 — Turned into a citation string** (`SearchHit.citation` in `core/vectorstore.py`):

| Situation | Citation |
|---|---|
| One page | `handbook.pdf p.12` |
| Crosses pages | `handbook.pdf pp.12-13` |
| No pages (docx, txt, md) | `notes.md` |

**Step 6 (Day 2 preview).** The generation step puts this exact string as a **header** above each chunk in the prompt, for example `[handbook.pdf p.12]`, and the prompt tells the model to cite in that form. The model **copies** a real citation instead of inventing one.

**Scanned PDFs:** a scanned PDF is a picture of text, so pypdf gets no text from it. A page with fewer than 16 non-space characters counts as "no text". If fewer than **20%** of the pages have text, the upload fails with **`NoTextLayerError`** and a clear message. There is **no OCR** (Optical Character Recognition, reading text from images) yet. That is an honest limit.

## 4.10 The token counter is passed in (dependency injection)

The chunker's main function takes the chunk size (400), the overlap (80) and **a token-counting function** as arguments.

**Dependency injection** means a function **receives** the tool it needs as an argument, instead of creating or importing it itself.

Why here:

- Counting tokens correctly needs **bge's tokenizer**, which lives behind `app/providers/` (project rule: vendor code only in the provider layer).
- Taking `count_tokens` as an argument keeps `chunking.py` **pure**: no PyTorch, no model loading, and **tests run instantly** with the cheap `len // 4` estimate.
- If the embedder is swapped, ingestion simply passes the new embedder's `count_tokens`, and the chunker is automatically correct for the new model.

## 4.11 Other chunking strategies (and why not)

| Strategy | How it works | Why not (for now) |
|---|---|---|
| **Fixed-size slicing** | Cut every N characters or tokens | Cuts mid-word and mid-sentence; ignores paragraphs |
| **One chunk per page** | Each page = one chunk | Pages vary a lot in size, and a sentence that crosses a page break is split |
| **One chunk per paragraph** | Each paragraph = one chunk | Sizes vary wildly: a 5-token heading vs a 900-token paragraph (truncated) |
| **Recursive with overlap** (ours) | Cut at the best boundary that makes the piece fit, pack greedily, overlap | — Simple, fast, respects structure, predictable sizes |
| **Semantic chunking** | Embed every sentence; cut where the meaning changes | Possibly better, but an extra embedding pass for every sentence, plus a threshold to tune. Worth it only once an evaluation set shows chunking is the bottleneck |
| **LLM-based chunking** | Ask an LLM to split the document | Best quality, very high cost per document |

## 4.12 How `core/chunking.py` is organised (key ideas, no code)

**Retrieval quality is capped in this file:** if a fact is split badly, no embedder, reranker or LLM can recover it.

- **Two data types.** A *TextBlock* (text + page) is what extraction produces. A *Chunk* (text, its number in the document, its token count, page start, page end) is what gets embedded. Both are **read-only (frozen)**: once a chunk is embedded, its vector *means* that text, and changing the text afterwards would silently break the link.
- **The chunk number** is used to build the chunk's ID in Qdrant, so re-ingesting a document overwrites its old chunks instead of duplicating them (Day 2).
- **The separator list** goes from best to worst cut: paragraph, line, sentence, clause, word. The sentence rule splits at the space *after* a full stop, question mark or exclamation mark, so the punctuation stays with its sentence (this is a regex *lookbehind*). It is not perfect: "Dr. Rao" or "3.14" can cause a wrong cut, but a few wrong sentence cuts cost far less than not trying.
- **The recursive splitter** keeps a piece that fits, cuts by length when no separator is left, skips to the next separator when the current one does not appear (otherwise it would call itself forever on the same text), and otherwise splits and repeats on each part. Its depth is at most 5, one level per separator, whatever the size of the document.
- **The packer** walks through the pieces in order and adds each one to the current chunk until the next one would go over 400. Then it closes the chunk, starts the next one with the overlap tail, and continues. At the end, a small last chunk is merged.
- **The overlap tail** walks **backwards** from the end of the closed chunk and takes whole pieces while they fit in 80 tokens. It never takes the first piece, so the tail can never be the whole chunk (trap 2 in section 4.8).
- **Complexity:** linear in the length of the text, O(T).

## 4.13 Gotchas for Topic 3

1. Sizing chunks by characters instead of tokens → code, URLs and IDs overflow 512 and are silently truncated.
2. Forgetting the 2 special tokens → a chunk of exactly 512 overflows by 2.
3. Overlap ≥ chunk size → infinite loop (guarded).
4. Chunking page by page → a forced cut at every page break.
5. Keeping runt chunks → they waste candidate places.
6. Changing chunk text after embedding → the vector no longer matches the text.
7. Empty chunks (blank scanned pages) → near-zero vectors that match everything weakly. They are skipped in `_segment`, and the embedder refuses them.

---

# PART 5 — Interview question bank (questions only)

> **Claude:** ask from here. The first question of each topic is the **CV opener**. Choose the others so that every ★ keyword is covered. "Follow-ups" are suggestions; base the real follow-up on what the user actually said. Model answers are in Part 6, with the same numbers.

## 5.1 Topic 1 — The project, RAG, multi-tenancy, architecture

| # | Question | ★ Keyword | Likely follow-ups |
|---|---|---|---|
| **1.1** | **CV opener:** "Your CV says you built a *multi-tenant RAG SaaS*. Walk me through Multi-Mind." | RAG, multi-tenant, SaaS | "Who is the user?" · "What did *you* build yourself?" |
| 1.2 | "What is RAG, in simple words?" | RAG | "Where does the 'retrieval' happen in your code?" |
| 1.3 | "Why RAG and not fine-tuning?" | RAG | "When *would* you fine-tune?" · "Can you combine them?" |
| 1.4 | "Models now take very long prompts. Why not just put all the documents in the prompt?" | RAG | "At what size would you switch?" |
| 1.5 | "What does multi-tenant mean in your project?" | multi-tenant | "Where does `org_id` come from?" · "Why not one database per customer?" |
| 1.6 | "What makes this a SaaS and not just a RAG script?" | SaaS | "How do plans and limits work?" (one line; Day 5) |
| 1.7 | "Draw / describe the architecture. What are the main paths?" | — | "Why is ingestion in the background?" · "What is the slowest step of each path?" |
| 1.8 | "What is in Postgres and what is in Qdrant? Why two databases?" | Qdrant | "Why store the chunk text in Qdrant too?" |
| 1.9 | "What runs in Docker?" | Docker | "What does the app run on in production?" · "Container vs virtual machine?" |
| 1.10 | "In `main.py`, why is the Qdrant client created at startup and not per request?" | — | "What if Qdrant is down when the API starts?" |
| 1.11 | "Your CV says *in minutes*. What happens in those minutes?" | in minutes | "What if the worker crashes halfway?" (one line; Day 2) |

## 5.2 Topic 2 — Embeddings and vector search

| # | Question | ★ Keyword | Likely follow-ups |
|---|---|---|---|
| **2.1** | **CV opener:** "Your CV says *bge-small-en-v1.5 embeddings*. Why that model?" | bge-small | "What does it cost you?" · "What would you use for Hindi documents?" |
| 2.2 | "What is an embedding?" | bge-small | "How is the model trained to do that?" |
| 2.3 | "What is the dimension of your embeddings, and what does dimension trade off?" | bge-small | "How much storage for a million chunks?" |
| 2.4 | "Cosine similarity, dot product or Euclidean distance: which do you use and why?" | — | "Why normalize?" · "Why is your collection set to cosine if you normalize anyway?" |
| 2.5 | "Why are queries and documents embedded differently?" | bge-small | "What happens if you forget the prefix?" |
| 2.6 | **CV opener for Qdrant:** "Your CV says *Qdrant*. Why Qdrant? Why not pgvector, FAISS or Pinecone?" | Qdrant | "Why one collection for all customers?" |
| 2.7 | "What is HNSW? Is your search exact?" | Qdrant | "How does approximate search not hurt your answers?" · "Which knob would you turn if recall is low?" |
| 2.8 | "What happens if you change the embedding model?" | bge-small | "How would you do it without downtime?" |
| 2.9 | "What does one point in Qdrant contain in your system?" | Qdrant | "Why a payload index?" |
| 2.10 | "Semantic search vs keyword search: when does yours fail?" | — | "How would you fix it?" |

## 5.3 Topic 3 — Tokens and chunking

| # | Question | ★ Keyword | Likely follow-ups |
|---|---|---|---|
| **3.1** | **CV opener:** "Your CV says *page-level citations*. Where does the page number come from?" | page-level citations | "A chunk crosses two pages. What does the citation say?" · "What about Word files?" |
| 3.2 | "Why do you chunk documents at all?" | — | "Why not one chunk per page?" |
| 3.3 | "How did you choose the chunk size?" | — | "What goes wrong if chunks are too big? Too small?" · "Your plan said 600. Why 400?" |
| 3.4 | "What is a token? Why is one word not one token?" | — | "Why count with the model's own tokenizer?" |
| 3.5 | "Why overlap, and how much does it cost?" | — | "Why not 50% overlap?" |
| 3.6 | "How does your chunker decide where to cut?" | — | "What happens with a long line of code with no spaces?" |
| 3.7 | "What happens to a tiny last chunk?" | — | "Why only the last one?" |
| 3.8 | "What happens if someone uploads a scanned PDF?" | — | "How would you support it?" |
| 3.9 | "Why is the token counter passed into the chunker as an argument?" | — | "What is dependency injection?" |
| 3.10 | "How would you know whether chunking or the embedder is the problem?" | — | (Day 5 preview; reasoning is enough) |

## 5.4 Rapid fire (10 minutes, short answers, ★ first)

1. RAG stands for?
2. One sentence: what is multi-tenant?
3. Embedding dimension of bge-small-en-v1.5?
4. The embedder's maximum input in tokens?
5. Chunk size and overlap in your code?
6. Which vector database, and which index does it use?
7. Which two fields is every search filtered on?
8. Cosine similarity of two normalized vectors equals what?
9. What does SaaS stand for?
10. Which LLM is the default, and which is the fallback?
11. Where does the page number of a chunk first get attached?
12. What runs in Docker in development?
13. What does a Celery worker do in your project?
14. What two jobs does Redis do?
15. Name the two paths of the system.
16. What does "approximate" mean in approximate nearest neighbour search?
17. Why is the query prefixed?
18. What happens to text beyond 512 tokens?
19. How many chunks does the LLM see per question?
20. Name one honest limit of the project.

---

# PART 6 — Model answers

> **Read these only after you have answered.** They are written to be **spoken**: first person, plain English, about 30–60 seconds each. Don't memorise word for word; remember the **order of ideas**.

## 6.1 Topic 1 answers

**1.1 — Walk me through Multi-Mind.**
> "Multi-Mind is a multi-tenant RAG SaaS. A company signs up, uploads its own documents like PDFs and Word files, and within minutes it gets a support chatbot that answers only from those documents, with the file and page for each answer. They add it to their website with one script tag. Behind it there are two paths. Ingestion runs in the background with Celery and Redis: extract the text page by page, chunk it, embed each chunk with bge-small, and store the vectors in Qdrant tagged with the org and the chatbot. The chat path embeds the question, gets the 40 nearest chunks from Qdrant, always filtered by org and chatbot, reranks them to the best 6, and streams a grounded answer from Gemini, with Groq as the fallback. 'Multi-tenant' means all customers share the same system, but each sees only its own data. I enforced that in the search function itself and tested it with adversarial tests."

*Follow-up — "What did you build yourself?"* → "The whole backend: the provider layer, ingestion, chunking, retrieval, the chat API with streaming, the isolation, metering and rate limiting, the widget and Stripe billing in test mode, plus the tests. The dashboard is in Next.js. I used Clerk for login rather than building it."

**1.2 — What is RAG?**
> "RAG means Retrieval-Augmented Generation. A language model doesn't know a company's private documents, so for each question we first *retrieve* the most relevant pieces of the company's documents, we *augment* the prompt by adding those pieces, and then the model *generates* an answer using only them. It's like an open-book exam: the model isn't retrained, we just give it the right pages at the moment of the question. In my project the retrieval is in `core/retrieval.py`: embed the question, search Qdrant, rerank."

**1.3 — Why RAG and not fine-tuning?**
> "Fine-tuning changes the model's weights. It's good for teaching style or format, but not reliable for facts. Three reasons I chose RAG. First, updates: with RAG a new document is searchable in minutes; with fine-tuning I'd have to retrain. Second, citations: RAG knows exactly which chunk an answer came from, so I can show the page. A fine-tuned model can't tell you where a fact came from. Third, multi-tenancy: with RAG one model serves every customer and each customer's data is searched separately; with fine-tuning I'd need one model per customer. I would fine-tune for tone or format, and I could combine both: fine-tune for style, RAG for facts."

*Follow-up — "When would you fine-tune?"* → "When the problem is *how* the model answers: a fixed output format, a brand voice, or very specialised language the base model handles badly. Not for facts that change."

**1.4 — Why not put all documents in the prompt?**
> "For a small document that works, but it doesn't scale. Cost and latency grow with the size of all the documents on *every* question, even though only a few paragraphs matter. Models also tend to miss facts in the middle of very long prompts, which is called 'lost in the middle'. And I'd lose clean citations. With RAG I send about six chunks, a few thousand tokens, so it's cheaper and faster, and I know exactly which sources were used."

**1.5 — What does multi-tenant mean in your project?**
> "A tenant is one customer organization. Multi-tenant means all organizations share the same running system, the same API, the same Postgres and the same Qdrant collection, but each one sees only its own data. It's like an apartment building: a shared building, but your key opens only your flat. In my project every Postgres row has an `org_id`, and every vector in Qdrant is tagged with `org_id` and `chatbot_id`. Every search must filter on both. The search function won't even accept a call without them. The org ID always comes from the server side, from the verified login token or the bot key, never from the request body, because the client could send a fake one."

*Follow-up — "Why not a database per customer?"* → "That's physical isolation: safer by default, but every sign-up would mean creating infrastructure, and thousands of Qdrant collections each have their own index overhead. Shared storage with mandatory filters is the documented Qdrant pattern for multi-tenancy. The cost is that isolation becomes my code's responsibility, which is why I made the filter impossible to skip and wrote adversarial tests for it."

**1.6 — SaaS vs a script?**
> "A script answers questions over one folder for one person. A SaaS is a product that many organizations sign up for and use in the browser, and we run it for them. So Multi-Mind has login through Clerk, organizations and multiple chatbots each, plans with monthly message caps and a rate limit, Stripe subscriptions in test mode, a dashboard to manage everything, a widget for their website, background workers, logging, health checks and tests."

**1.7 — The architecture and the two paths.**
> "There are two paths. The ingestion path is slow and runs once per document, in the background. The API saves the upload, creates a document row with status 'pending' and queues a Celery job in Redis. The worker extracts the text page by page, chunks it into about 400-token pieces with overlap, embeds them with bge-small, upserts them into Qdrant with the org, bot and page metadata, and marks the document 'ready'. The chat path must be fast. The widget calls the FastAPI chat endpoint with the bot key. We resolve the org and bot on the server, check the rate limit in Redis, reserve one message from the monthly quota in Postgres, embed the question, search Qdrant for the top 40 with the tenant filter, rerank to the top 6, build a grounded prompt with citation headers, and stream the answer from Gemini with Server-Sent Events. Finally we save the conversation."

*Follow-up — "Why is ingestion in the background?"* → "Embedding a big PDF on a CPU can take longer than an HTTP request should wait, and it would tie up the API. So the API just accepts the job and returns, the worker does the heavy work with retries, and the dashboard shows the status."

*Follow-up — "Slowest step of each path?"* → "Ingestion: embedding all the chunks. Chat: the LLM generating the answer, which is why we stream it. The reranker is the second slowest in chat."

**1.8 — Postgres vs Qdrant.**
> "Postgres holds the business data: organizations, users, chatbots, documents and their status, conversations and messages, usage counts and subscriptions. Qdrant holds one point per chunk: the 384-number vector plus a payload with the org ID, chatbot ID, document ID, file name, the chunk text and its page range. They do different jobs. Postgres is best at exact queries and transactions, for example safely counting messages when many requests arrive together. Qdrant is best at 'find the 40 nearest vectors within this tenant'. I keep the chunk text in Qdrant too, so a search returns the text and pages directly, without 40 extra database lookups per question."

**1.9 — What runs in Docker?**
> "In development, docker-compose runs the three data services: Postgres 16, Redis 7 and Qdrant, each with a healthcheck and a named volume so data survives restarts. The FastAPI app and the Celery worker run directly on my machine so they reload fast. One detail: I mapped Postgres to host port 5433, because a Postgres already installed on Windows was using 5432, and Windows silently let both bind, so connections went to the wrong server. In production the plan is Neon for Postgres and containerizing the app in the deploy phase, which I haven't done yet."

*Follow-up — "Container vs virtual machine?"* → "A virtual machine runs a full guest operating system on emulated hardware. A container is just an isolated process that shares the host's kernel, so it starts in seconds and uses much less memory."

**1.10 — Why create the Qdrant client at startup?**
> "The client holds a connection pool. If I created one per request, every chat message would open and throw away connections, and under load the server runs out of sockets. So it's built once in FastAPI's lifespan and closed once at shutdown. It doesn't connect until the first query, so if Qdrant is down the API still starts and the health check still answers. Otherwise a load balancer could take the app out of service because of a problem in a different system."

**1.11 — "In minutes": what happens?**
> "The upload request only validates the file, saves it, creates a document row as 'pending' and queues a job, so it returns right away. A Celery worker picks it up, marks it 'processing', extracts the text page by page, chunks it, embeds the chunks in batches and writes them to Qdrant, waiting until the points can be searched. Then it marks the document 'ready'. From that moment the bot can answer from it. For a normal document that's seconds to a few minutes on a CPU."

## 6.2 Topic 2 answers

**2.1 — Why bge-small-en-v1.5?**
> "Four reasons. It's free and open source, so there's no cost per call. It runs locally on CPU, so customer documents never leave our server and there are no API rate limits. It's small, about 130 megabytes, with 384-dimensional vectors, so it's fast on a CPU and the index stays small. And its quality is strong for its size on the MTEB benchmark, good enough that chunking matters more than the model in my system. What I give up: it's English only, it reads at most 512 tokens and silently cuts the rest, and it's less accurate than large models. Because of my provider factory I can switch to, say, OpenAI embeddings by changing the config and re-embedding."

*Follow-up — "Hindi documents?"* → "I'd switch to a multilingual model like BGE-M3, behind the same interface, and re-embed those bots. The reranker would also have to be multilingual."

**2.2 — What is an embedding?**
> "An embedding is a list of numbers that represents the meaning of a text. For bge-small it's 384 numbers. The model is trained so that texts with similar meaning get vectors that are close together, so 'Can I get my money back?' lands near 'Refund policy', even though they share no words. It's like GPS coordinates for meaning. The model learns this with contrastive training: it pulls a question and its matching passage together and pushes unrelated pairs apart."

**2.3 — Dimension and its trade-off.**
> "The dimension is the length of the vector, 384 for bge-small. More dimensions can store finer differences in meaning, but they cost more storage, more memory and slower comparisons, and usually come with a bigger model. 384 floats at 4 bytes each is about 1.5 kilobytes per chunk, so a million chunks is about 1.5 gigabytes of raw vectors. An OpenAI small embedding with 1,536 numbers would be four times that."

**2.4 — Cosine, dot or Euclidean?**
> "I use cosine similarity. It measures the angle between two vectors, so it compares direction, and for text the direction carries the meaning while the length doesn't. The embedder normalizes every vector to length one, and then cosine is exactly the dot product, which is cheaper to compute. Euclidean distance gives the same ranking on unit vectors. I still set the Qdrant collection to cosine, so that if I swap to an embedder that doesn't normalize, the ranking stays correct instead of quietly favouring longer vectors."

**2.5 — Why queries and documents are embedded differently.**
> "bge is an asymmetric model: it was trained with an instruction added in front of queries, 'Represent this sentence for searching relevant passages', and nothing in front of passages. So at chat time I add that prefix to the question, and at ingestion I embed chunks as they are. If you forget the prefix nothing crashes, but recall drops, especially on short questions. That's why my embedder interface has two methods, `embed_query` and `embed_documents`, so the difference can't be forgotten."

**2.6 — Why Qdrant?**
> "My key requirement was filtered search, because every query must stay inside one org and one chatbot. Qdrant is built for that: I put keyword payload indexes on `org_id` and `chatbot_id`, and the filter is applied during the HNSW search, not after it. It's open source, free, runs in Docker locally and has a cloud free tier. pgvector was the closest alternative, since I already use Postgres, but filtered approximate search there can return fewer results than requested, and I didn't want vector search load on my main database. FAISS is a library, not a server, so it has no persistence or filtering of its own and can't be shared between the API and the worker. Pinecone is paid and closed source."

*Follow-up — "Why one collection for all customers?"* → "Each collection has its own HNSW graph and files. Thousands of customers would mean thousands of graphs, and a schema operation on every sign-up. With one collection a new customer is just new points with a new org ID. The trade-off is that isolation becomes application logic, so I made the filter mandatory in the function signature and tested it."

**2.7 — What is HNSW? Is the search exact?**
> "HNSW stands for Hierarchical Navigable Small World. It's a layered graph: each vector is linked to its near neighbours, the top layers have few nodes and long links, and the lower layers have more nodes and short links. A search starts at the top, greedily moves to whichever neighbour is closer to the query, then drops a layer and repeats, like taking the motorway first and then local streets. That's about log N steps instead of comparing against every vector. It's approximate, so it can occasionally miss a true nearest neighbour. That's why I search wide, top 40, and then rerank. A near-miss would have to fall out of the top 40 to be lost."

*Follow-up — "Recall is low; what do you turn?"* → "First `ef`, the number of candidates kept at query time. It costs some latency but needs no rebuild. Only if that's not enough would I raise `m` or `ef_construct`, which means rebuilding the index."

**2.8 — Changing the embedding model.**
> "Vectors from different models live in different spaces, so they can't be compared, even with the same dimension. If the dimension differs, Qdrant rejects the vectors, which is the safe case. If it's the same, the search just returns nonsense with no error. So every document must be re-embedded with the new model into a new collection. I store the embedding model and dimension per chatbot in Postgres, ingestion checks the collection's dimension before it writes and refuses to continue on a mismatch, and I wrote a `reembed` script so switching is one command."

*Follow-up — "Without downtime?"* → "Re-embed into a new collection while the old one keeps serving, then switch the bot over when the new one is complete, and delete the old one later. That's a blue-green switch."

**2.9 — What a Qdrant point contains.**
> "An ID, the 384-number vector, and a payload: the org ID, the chatbot ID, the document ID, the source file name, the chunk text, the chunk index, and page start and page end. The ID is deterministic, built from org, bot, document and chunk index, so re-ingesting overwrites instead of duplicating. The org, chatbot and document IDs have keyword payload indexes, so filtering on them is fast."

**2.10 — Semantic vs keyword search; when it fails.**
> "Semantic search matches meaning, so it finds 'refund policy' for 'money back'. Keyword search matches exact words, which is better for exact things like product codes, error codes or names. My system is dense-only, so it can miss a question like 'what is SKU-4471?'. The fix is hybrid search: run a keyword search like BM25 alongside the vector search and merge the results before reranking. It's not built yet. It's on my list of next steps."

## 6.3 Topic 3 answers

**3.1 — Where does the page number come from?**
> "It starts at extraction. I read PDFs with pypdf one page at a time and create one text block per page, with the page number counted from one, the number a reader sees. The chunker processes all pages as one continuous stream, but every piece remembers its page, so each chunk records a page start and a page end. Those go into the Qdrant payload with the file name. At answer time they become a citation like 'handbook.pdf p.12', or 'pp.12 to 13' if the chunk crosses a page break, and that string is put above the chunk in the prompt so the model copies a real citation. Word and text files have no fixed pages, so the citation is just the file name. I don't invent a page."

*Follow-up — "A chunk crosses pages 12 and 13?"* → "Page start is 12 and page end is 13, so the citation says 'pp.12-13'. I chunk across page breaks on purpose. Chunking each page separately would force a cut at every page break, and that's exactly where a sentence often continues."

**3.2 — Why chunk at all?**
> "Four reasons. The embedder reads at most 512 tokens and silently drops the rest. One vector for a whole document blurs many topics into one, so it matches nothing well. The LLM should see only the few relevant passages, which is cheaper and less noisy. And small chunks give precise citations, a page instead of the whole document."

**3.3 — How did you choose the chunk size?**
> "From the constraints. The embedder's hard limit is 512 tokens with silent truncation, so I chose 400 tokens with 80 tokens of overlap. That leaves headroom for merging a small last chunk and for counting differences. My original plan said about 600 tokens, but when I checked the model limit I saw that 600 would be cut off without any error. 400 is also big enough to keep a fact with its context, and six chunks fit my 3,000-token context budget. Too big gets truncated and blurs topics; too small separates facts from their subject. The proper way to tune it is with an evaluation set, which I haven't built yet."

**3.4 — What is a token?**
> "A token is the unit a model actually reads, usually a piece of a word. Common words are one token, and rare words are split into smaller known pieces. bge uses a WordPiece vocabulary of about 30,000 pieces. Each input also gets two special tokens, CLS and SEP, which take two of the 512 slots. The rule of thumb is about four characters per token for English prose, but code, URLs and IDs break into many more tokens. So I count tokens with the embedding model's own tokenizer, not by characters and not with OpenAI's tiktoken, because the limit is in *this* model's tokens."

**3.5 — Why overlap, and the cost.**
> "If a cut falls in the middle of a fact, the fact exists whole in neither chunk, and nothing downstream can recover it. Overlap repeats up to 80 tokens of whole sentences from the end of one chunk at the start of the next, so a fact that crosses the boundary is complete in at least one chunk. The cost is more vectors: the number of chunks is about total tokens minus overlap, divided by chunk size minus overlap. For 100,000 tokens that's about 312 chunks instead of 250, roughly 25% more. Fifty percent overlap would nearly double the index for little extra recall, so I kept it at 20%."

**3.6 — How does the chunker decide where to cut?**
> "It's a recursive splitter with a hierarchy of separators: paragraph, then line, then sentence, then clause, then word. If a piece fits in 400 tokens it's kept. If not, it's split at the best separator that exists, and only the parts that are still too big go down to the next level. So most cuts land on paragraph boundaries. If a piece has no separator at all, like minified code or a base64 string, it's cut by length as a last resort. Then the pieces are packed greedily, in document order, into chunks of up to 400 tokens, with the overlap tail carried into the next chunk."

**3.7 — The tiny last chunk.**
> "A document rarely divides evenly, so the last chunk is often a fragment like 'and that concludes section four'. It can't answer anything, but it still takes one of the 40 candidate places. If the final chunk is under 48 tokens, I merge it into the previous one. The result can be up to about 447 tokens, which is still under 512. I only do this for the last chunk, because a tiny chunk anywhere else would mean a bug in the splitter, and I want to see that, not hide it."

**3.8 — A scanned PDF.**
> "A scanned PDF is just images, so pypdf extracts almost no text. I treat a page with fewer than 16 non-space characters as having no text. If fewer than 20% of the pages have text, ingestion fails with a clear 'no text layer' error, and the document is marked 'failed' with that message. That's better than indexing it as zero chunks and then having the bot say 'I don't know' about a document the user just uploaded. There's no OCR yet. To support scans I'd add an OCR step, like Tesseract or a cloud OCR service, before chunking."

**3.9 — Why pass the token counter in?**
> "That's dependency injection: the chunker receives the counting function instead of importing it. Counting correctly needs the embedding model's tokenizer, which lives in my provider layer. Passing it in keeps the chunker pure, with no PyTorch import and no model loading, so its tests run instantly with a cheap estimate. And if I swap the embedder, ingestion passes the new model's counter and the chunker is automatically correct."

**3.10 — Chunking or embedder: which is the problem?**
> "I'd measure instead of guessing. I'd build a small evaluation set of questions with the chunk that should answer each one, then check retrieval recall: is the right chunk in the top 40, and in the top 6? If the answer text is split across two chunks, or never appears whole in one chunk, that's chunking. If the right chunk exists but ranks low, that's the embedder or the reranker. Then change one thing at a time and measure again."

## 6.4 Rapid-fire answers

1. Retrieval-Augmented Generation.
2. Many organizations share one system; each sees only its own data.
3. 384.
4. 512 tokens (including the 2 special tokens).
5. 400 tokens per chunk, 80 tokens overlap.
6. Qdrant, with an HNSW index.
7. `org_id` and `chatbot_id`.
8. Their dot product.
9. Software as a Service.
10. Gemini (`gemini-2.0-flash`) is the default; Groq (`llama-3.3-70b-versatile`) is the fallback.
11. At extraction: one `TextBlock` per PDF page, with its page number.
12. Postgres, Redis and Qdrant. The app and the worker run on the host.
13. Runs ingestion in the background: extract → chunk → embed → store.
14. The Celery job queue, and the rate-limit token buckets.
15. Ingestion and chat.
16. It may occasionally miss a true nearest neighbour, in exchange for much faster search.
17. bge is asymmetric: it was trained with an instruction in front of queries; without it, recall drops.
18. It is cut off silently: no error, and the text is just not in the vector.
19. 6 (after reranking from 40).
20. Any one of: no evaluation numbers yet · not deployed · English-only models · no OCR for scanned PDFs · no hybrid (keyword) search · Stripe only in test mode.

---

# PART 7 — Spoken drill solutions (no code)

## Drill 1 (Topic 1) — Say both paths, with a file for each step

**Ingestion:**
1. Dashboard upload → `api/documents.py`: validate type, size and plan limit, save the file, create the document row as *pending*, queue the job.
2. The job waits in **Redis**.
3. `workers/ingest_tasks.py`: the Celery worker picks it up and sets *processing*.
4. `core/ingestion.py` runs the steps in order:
   - `core/extraction.py`: file → one text block per PDF page, with its page number
   - `core/chunking.py`: → chunks of up to 400 tokens, 80 overlap, page start and end
   - `providers/embeddings/bge_local.py`: → 384-number vectors, in batches of 64
   - `core/vectorstore.py`: upsert into Qdrant with org, bot, document, file name and pages
5. Status → *ready*, or *failed* with a readable error.

**Chat:**
1. Question from the widget or the playground → `api/chat.py`.
2. `security/bot_key.py` or `security/clerk.py`: org and bot found on the server.
3. `security/rate_limit.py`: token bucket in Redis, 20 per minute, burst 10.
4. `core/metering.py`: reserve 1 message from the monthly cap; refund on failure.
5. `core/chat.py`: follow-up handling; runs the turn.
6. `core/retrieval.py`: embed the question with the prefix → Qdrant top 40, filtered by org and bot (`core/vectorstore.py`) → cross-encoder rerank to the top 6 (`providers/rerank/bge_local.py`).
7. `core/generation.py` + `prompts/grounded_answer.txt`: a `[file p.N]` header on each chunk, grounded prompt.
8. `providers/llm/`: Gemini, with Groq as fallback → streamed to the browser with SSE.
9. Save the conversation and messages in Postgres.

**Scoring:** 5 = both paths complete, in the right order, with files. Take off a point for each missing step or wrong order (for example, quota before rate limit).

## Drill 2 (Topic 2) — Cosine similarity by hand, then explain it

**Task:** A = [1, 2, 2], B = [2, 1, 2]. Find the cosine similarity aloud, then explain why the project normalizes vectors.

**Solution to say:** "The dot product is 1×2 + 2×1 + 2×2 = 8. The length of A is the square root of 1 + 4 + 4, which is 3, and the length of B is also 3. So the cosine is 8 divided by 9, about 0.89: very similar. If both vectors are normalized to length 1, the division by the lengths disappears, so the cosine *is* the dot product. That's cheaper, so the embedder normalizes every vector once and Qdrant compares them quickly. Comparing a question with every stored vector is brute force, N times 384 multiplications; Qdrant's HNSW index avoids that by walking a graph in about log N steps."

**Common mistakes:** forgetting the square root in the length; saying "cosine is distance" (it is a *similarity*: higher means closer); not knowing why normalization helps.

## Drill 3 (Topic 3) — Overlap maths and how the chunker cuts

**Task 1:** A document has 100,000 tokens. Chunk size 400, overlap 80. About how many chunks, with and without overlap? What does the overlap cost?

**Solution to say:** "Without overlap it's 100,000 divided by 400, which is 250 chunks. With overlap each new chunk only moves forward by 400 minus 80, which is 320 tokens, so it's about 100,000 divided by 320, around 312 chunks. That's about 25% more vectors to embed and store. That's the price of making sure a fact that crosses a boundary is complete in at least one chunk. If the overlap got close to the chunk size, the step forward would get close to zero and the number of chunks would explode, which is why I keep it at 20%."

**Task 2:** Explain aloud how the chunker cuts a page with three paragraphs of 150, 600 and 200 tokens.

**Solution to say:** "The whole page is 950 tokens, too big, so it splits on paragraphs. The 150 and the 200 paragraphs fit. The 600 paragraph is still too big, so only that one goes down a level: there are no line breaks inside, so it splits on sentences, and each sentence fits. Then the packer joins the pieces back in order into chunks of up to 400 tokens, carrying up to 80 tokens of whole sentences into the next chunk. If the last chunk is under 48 tokens, it's merged into the one before."

**What the real chunker does that a simple word-splitter does not:** it counts real tokens with the model's own tokenizer; it cuts at paragraphs, then sentences, not every N words; it keeps page numbers; it merges a small last chunk; it skips empty text.

# PART 8 — Numbers and honest limits (Day 1)

## 8.1 Numbers to know

| Number | Meaning | Where in code |
|---|---|---|
| 384 | Vector size of bge-small-en-v1.5 | `providers/embeddings/bge_local.py` |
| 512 | Max tokens the embedder reads (including `[CLS]` and `[SEP]`) | `bge_local.py` |
| ~130 MB | bge-small weights, downloaded once | `bge_local.py` |
| 32 | Texts per forward pass inside the embedder | `bge_local.py` |
| 64 | Chunks embedded and stored per ingestion batch | `core/ingestion.py` |
| 128 | Points per Qdrant upsert request | `core/vectorstore.py` |
| 400 / 80 | Chunk size / overlap in tokens (20%) | `core/chunking.py` |
| 48 | Below this, a final chunk is merged into the one before it | `core/chunking.py` |
| 112 | Headroom: 512 − 400 | `core/chunking.py` |
| ~4 | Characters per token for English prose (test estimate only) | `core/chunking.py` |
| 16 / 20% | Min characters for a page to count as text / min share of text pages before a PDF is called "scanned" | `core/extraction.py` |
| 25 MB | Max upload size | `config.py` |
| **40 → 6** (CV) | Vector-search candidates → chunks after reranking | `core/retrieval.py` |
| 6 | Earlier messages resent with each question | `config.py` |
| **20** / 10 (CV) | Rate limit per minute / burst, per widget key | `config.py` |
| **100 / 2,000 / 10,000** (CV) | Monthly messages: free / pro / business | `db/tables.py` |
| 5433 | Host port for Docker Postgres (5432 was taken) | `docker-compose.yml` |
| 6333 / 6334 | Qdrant REST / gRPC ports | `docker-compose.yml` |
| 13 | Isolation tests | `tests/test_isolation.py` |
| **194** (CV) vs 175 | CV number vs tests passing on this machine on 2026-11-23 (the Stripe test file needs `pip install stripe`) | `backend/tests/` |

## 8.2 Honest limits (say them before the interviewer finds them)

- **No measured quality numbers yet.** There is no evaluation set, so don't quote a recall or accuracy number. Say how you *would* measure it (question set → Recall@k, Day 5).
- **Not deployed yet.** It runs locally with Docker; deployment is the next phase.
- **English-only models:** bge-small-en-v1.5 and bge-reranker-base.
- **512-token embedder limit:** solved by chunking at 400.
- **Dense search only:** no keyword (hybrid) search, so exact codes and names can be missed.
- **Scanned PDFs are rejected:** no OCR.
- **Stripe is in test mode:** the full flow works with test cards, but no real money moves.
- **The CV test count (194) differs from what runs on this machine today (175 + one file that needs the `stripe` package).** Fix the environment and re-count before the interview.

---

# PART 9 — Glossary (every term used today)

| Term | Plain-English meaning |
|---|---|
| **ANN (approximate nearest neighbour)** | Finding vectors that are *almost certainly* the closest, much faster than checking every one; it may occasionally miss one. |
| **API** | A set of URLs that programs call to ask a server to do something. |
| **async / event loop** | A way for one thread to handle many requests by switching to another while one is waiting (for the network, for example). The event loop does the switching. |
| **Batch** | A group of items processed together, for speed and to keep memory use stable. |
| **BM25** | A classic keyword-search scoring method. It ranks documents by how often the query's words appear in them, adjusted for document length. |
| **Brute force / full scan** | Comparing the query with every stored vector. Exact but slow at scale. |
| **Celery** | A Python library that runs jobs in background worker processes, taking them from a queue. |
| **Chunk** | A small piece of a document (up to ~400 tokens here) that is embedded and searched on its own. |
| **Citation** | The source of an answer, such as `handbook.pdf p.12`. |
| **Collection (Qdrant)** | A named set of points with the same vector size and distance type. Ours is `chunks`. |
| **Connection pool** | A set of open network connections that are reused instead of opened for every request. |
| **Container** | An isolated running process created from a Docker image. |
| **Contrastive learning** | Training by pulling matching pairs together and pushing non-matching pairs apart. |
| **CORS** | The browser rule that controls which websites may call an API on another website. |
| **Cosine similarity** | How similar two vectors' directions are: 1 = same, 0 = unrelated, −1 = opposite. |
| **Cross-encoder / reranker** | A model that reads the question and a chunk *together* and scores how relevant they are. Accurate but slower. |
| **Dense search** | Search with embeddings (vectors full of numbers), the opposite of keyword search. |
| **Dependency injection** | Passing a function or object *into* code as an argument, instead of the code creating it itself. |
| **Dimension** | The number of values in a vector: 384 here. |
| **Docker / docker-compose** | A tool for running software in containers / a file that starts several containers together. |
| **Dot product** | Multiply matching numbers of two vectors and add them up. |
| **Double-checked locking** | Check, take a lock, check again, so that only one caller does an expensive one-time job. |
| **Embedding** | A list of numbers that represents the meaning of a text. |
| **Euclidean distance** | The straight-line distance between two points. |
| **Evaluation set** | A list of questions with known correct answers or chunks, used to measure quality. |
| **FastAPI** | A modern async Python framework for building APIs. |
| **Fine-tuning** | Training an existing model more on your own data, which changes its weights. |
| **Greedy algorithm** | One that makes the best local choice at each step without planning ahead. |
| **Hallucination** | When an LLM produces fluent but false information. |
| **Healthcheck** | A small test that tells whether a service is alive and ready. |
| **HNSW** | Hierarchical Navigable Small World: a layered graph index for fast approximate vector search. |
| **Hybrid search** | Combining keyword search (like BM25) with vector search. |
| **Idempotent** | Safe to repeat: doing it twice gives the same result as doing it once. |
| **Iframe** | A window inside a web page that shows another page. |
| **Ingestion** | The process that turns an uploaded file into searchable vectors. |
| **JWT** | JSON Web Token: a signed token that proves who the user is. |
| **Lifespan (FastAPI)** | Code that runs once at app startup and once at shutdown. |
| **LLM** | Large Language Model, such as Gemini or Llama. |
| **Load balancer** | A server that spreads incoming traffic over several copies of an app and removes unhealthy ones. |
| **"Lost in the middle"** | LLMs tend to overlook information in the middle of very long prompts. |
| **Metering** | Counting usage (messages) per organization, to enforce plan limits. |
| **MTEB** | Massive Text Embedding Benchmark: a public leaderboard comparing embedding models. |
| **Multi-tenant** | Many customers share one system, and each sees only its own data. |
| **N+1 query problem** | One query to get a list, then one more query for each item: slow. |
| **Normalize (a vector)** | Scale it so that its length is 1. |
| **OCR** | Optical Character Recognition: reading text from images. |
| **Overlap** | Text repeated from the end of one chunk at the start of the next. |
| **Payload (Qdrant)** | Extra data stored with a vector: IDs, text, pages. |
| **Payload index** | An index on a payload field, so that filtering on it is fast. |
| **Point (Qdrant)** | One stored item: an ID, a vector and a payload. |
| **Pooling** | Combining the per-token vectors into one vector for the whole text. |
| **Postgres** | A relational SQL database. **Neon** is a hosted Postgres service. |
| **Provider factory** | Our code that picks which LLM, embedder or reranker to use, based on config. |
| **pypdf** | A Python library that reads text from PDFs. |
| **Qdrant** | An open-source vector database. |
| **RAG** | Retrieval-Augmented Generation: search the documents, then let the LLM answer from what was found. |
| **Rate limiting / token bucket** | Limiting requests per time unit / a bucket that refills with tokens; each request takes one. |
| **Recall** | Of all the relevant items, how many did the search find? |
| **Recursive splitting** | Splitting at the best separator, and splitting again only the parts that are still too big. |
| **Redis** | A very fast in-memory key-value store. |
| **Regex lookbehind** | A pattern like `(?<=\.)` that matches a position *after* a given character without consuming that character. |
| **Router (FastAPI)** | A group of related endpoints. |
| **Runt chunk** | A tiny leftover last chunk (< 48 tokens here). |
| **SaaS** | Software as a Service: hosted software that customers use in the browser and subscribe to. |
| **Semantic search** | Search by meaning instead of by exact words. |
| **Single-tenant** | Each customer gets their own separate infrastructure. |
| **Special tokens** | `[CLS]` and `[SEP]`, added to every input of BERT-style models. |
| **SSE (Server-Sent Events)** | A simple way for a server to push a stream of messages to the browser over one HTTP response. |
| **Subword** | A piece of a word that is used as a token. |
| **Tenant** | One customer organization. |
| **Token** | The unit a model reads; usually a word or a piece of one. |
| **Tokenizer** | The tool that splits text into tokens and maps them to IDs. |
| **Transaction** | A group of database changes that either all happen or none do. |
| **Transformer encoder** | The neural network (BERT-style) that reads tokens in context and produces vectors. |
| **Truncation** | Cutting off the text beyond a limit. Here it happens silently. |
| **Upsert** | Insert, or overwrite if the ID already exists. |
| **Vector** | An ordered list of numbers. |
| **Vector database** | A database built to store vectors and find the nearest ones quickly. |
| **Volume (Docker)** | Storage outside a container that survives when the container is removed. |
| **WordPiece** | The subword tokenization method used by BERT-style models; continuation pieces start with `##`. |
