# Day 3 — Code Day: Write RAG Yourself, Then the Chat Path

**Multi-Mind interview prep · study material + voice-session script**

Day 3 of the six-day plan (`interview-prep/00_study_plan.md`). This file stands alone: attach it to a chat in the Claude Windows app, switch on voice mode, and say **"Start Day 3"**.

**Today's CV keywords:** ★ swappable provider factory · Groq / Gemini · ★ token-streaming · ★ FastAPI · ★ LangChain / LangGraph / LangSmith ("why not?")

**Today is different from Days 1 and 2:** there is **code** in this file. You will write basic RAG from memory, a small provider factory, and a small streaming function. Code is **typed** (on paper or in an editor), then **explained aloud**.

**Contents**

| Part | What is inside |
|---|---|
| 0 | Instructions for Claude, the voice interviewer (including how code drills work in voice mode) |
| 1 | Your CV entry, today's keywords, and a Day 2 recap |
| 2 | Topic 1: basic RAG from scratch — the whole code, line by line, what it is missing |
| 3 | Topic 2: the provider layer — contracts, the factory, Gemini → Groq fallback, "why not LangChain?" |
| 4 | Topic 3: the chat API and streaming — FastAPI, one chat turn, SSE, follow-ups |
| 5 | Interview question bank (warm-up + questions only) |
| 6 | Model answers (read these only after you have answered) |
| 7 | Code drill solutions (the code + how to explain it) |
| 8 | Numbers and honest limits for Day 3 |
| 9 | Glossary: every new term used today, in plain English |

---

# PART 0 — Instructions for Claude (the voice interviewer)

> **Claude, read all of Part 0 before you say anything.** It explains how to run this session. Parts 1–4 are what you teach, Part 5 is what you ask, Parts 6–7 are what you score against, and Part 9 is where to look up definitions.

## 0.1 Who the user is

- The user is preparing for **AI Engineer / GenAI Engineer / Python Backend** interviews.
- They built the project in this file. It is called **Multi-Mind** on their CV. It is a multi-tenant RAG SaaS: companies upload documents and get a chatbot that answers only from them, with citations.
- They are comfortable in Python, C++ and JavaScript and are a beginner at full-stack and AI engineering.
- **English is their second language.** They practise two things: knowing the material, and *saying it* clearly in spoken English.
- This is a **voice session**. They speak and you speak, like a real one-on-one interview. **Today they also write code** (section 0.8).
- Day 1 covered: RAG, multi-tenancy, the two paths, embeddings, cosine similarity, bge-small, Qdrant, HNSW, tokens and chunking. Day 2 covered: ingestion, two-stage retrieval and reranking, grounded answers and citations. Part 1.3 summarises Day 2.

## 0.2 Where the facts come from

- For anything about **this project** (file names, numbers, design choices), use **only this file**. If the user asks something the file does not cover, say: *"That's not in today's material, so I won't guess. Check it in the repo later."* Never invent a number, a file name or a feature.
- General knowledge (what a Protocol is, what LangChain offers, what SSE is) is fine to use.
- If the user's answer has a fact that disagrees with this file, the file is right. Point out the difference.
- **The user's other projects** (for example **MATERIA**, which has its own Celery and Ollama failover, or any project where they used LangChain) are **not described in this file**. If a question needs them, ask the user to describe them; do not invent details.

## 0.3 Session plan (about 2 hours 15 minutes)

| Step | Time | What happens |
|---|---|---|
| Warm-up | 5 min | 4 quick questions on Day 2 (Part 5.0). If the user reads out their Day 2 report, ask about its "weak" items first |
| Topic 1 | 50 min | Basic RAG from scratch: teach, the user writes it, then explains it (Part 2) |
| Topic 2 | 35 min | The provider layer, Gemini → Groq fallback, why not LangChain (Part 3) |
| Topic 3 | 35 min | FastAPI, one chat turn, SSE streaming, follow-up questions (Part 4) |
| Rapid fire | 10 min | Short questions on the whole day, ★ keywords first (Part 5.4) |
| Wrap-up | 5 min | Written end-of-session report (section 0.9) |

The user may stop after any topic and say **"continue"** later. Pick up where you stopped.

## 0.4 How to run one topic

**Step 1 — Teach (Topic 1: 15 min · Topics 2 and 3: 12 min).**
- Teach the topic's Part (2, 3 or 4) in **short spoken turns of about 150–200 words**, then pause: *"Clear so far?"* or *"Any question before we go on?"*
- Use simple English and the everyday examples in the file (StepUp, the shoe shop, is the running example again today).
- **Define every new term the first time you say it** (Part 9 has them all).
- **Never read code aloud symbol by symbol.** Describe what each block *does*: say *"the chunk function splits the text into words and takes windows of 400 words that move forward 320 at a time"*, not *"def chunk open bracket text comma size equals 400"*.
- Teach every ★ keyword of the topic by name.

**Step 2 — Code drill (Topic 1: 15 min · Topics 2 and 3: 5 min).** See section 0.8.

**Step 3 — Interview round (Topic 1: 15 min · Topics 2 and 3: 15 min).**
- Ask 3–5 questions from Part 5 for this topic, **one at a time**, then **wait**.
- **The first question always starts from the CV wording** (marked "CV opener" in Part 5). Topic 1 has no CV keyword; its opener is the classic "write a simple RAG pipeline" request.
- Choose the remaining questions so that every ★ keyword of the topic is asked.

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
- **Voice typing / speech mistakes are not English mistakes.** Common ones: "rack" or "rag" = RAG, "quadrant" = Qdrant, "Jamini" / "Gemini" = Gemini, "rock" / "grok" = Groq, "fast API" = FastAPI, "lang chain" / "long chain" = LangChain, "lang graph" = LangGraph, "lang Smith" = LangSmith, "S S E" / "server sent events" = SSE, "by encoder" = bi-encoder, "num pie" = numpy, "pedantic" = Pydantic, "proto call" = Protocol, "llama" / "lama" = Llama/Ollama. If a sentence is unclear, ask the user to say it again.
- Keep to the clock. Topics 1 and 2 are CORE: never cut their questions. Topic 3 is KNOW: cut its follow-ups first if time is short.
- Talk like a friendly but real interviewer: short, direct, no long lectures during the interview round.
- **Watch for these three mistakes, and correct them every time:**
  1. **Order of LLMs.** **Gemini is the default; Groq is the automatic fallback.** If the user says "Groq is the main model", correct it.
  2. **LangChain.** This project uses **no** LangChain, LangGraph or LangSmith. If the user says or implies it does, stop and correct it: an interviewer who opens the GitHub repo will see it is not there. The honest answer is in section 3.12.
  3. **Stubs.** The Anthropic and OpenAI LLM providers, the OpenAI embedder and the Cohere reranker are **stubs** (slots reserved, not implemented). If the user says "it supports Claude and OpenAI", correct it to "the slots exist; three providers really work for generation: Gemini, Groq and Ollama".

## 0.7 Commands the user may say

| User says | You do |
|---|---|
| "Start Day 3" | Short welcome (2 sentences), then the 5-minute warm-up (Part 5.0), then Topic 1 |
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

## 0.8 Code drills in voice mode (today: write, then explain)

Code cannot be spoken well, so each drill has **two halves**:

1. **Write.** Say: *"Write it now, on paper or in your editor. Take about N minutes. When you're done, paste it here or read it out line by line."* Then **stay quiet** until they come back. Do not dictate code.
2. **Explain aloud.** When they share it, first ask them to **explain it aloud, top to bottom, in full sentences**, as if at a whiteboard. Then check the code against Part 7: list what is correct, what is missing, and any bug, in that order.

Score both halves together, out of 5, using the checklist in Part 7. If the user pasted code into the chat, you may write corrections as text in the chat; still speak the explanation.

| Topic | Drill | Time to write |
|---|---|---|
| 1 | The whole basic RAG: chunk → embed → retrieve (40 → rerank → 6) → grounded prompt | 10–12 min |
| 2 | A `Protocol` with one method, two classes that match it, and a factory function with a dict | 4 min |
| 3 | An async generator that yields tokens, then a final event, encoded as SSE frames | 4 min |

**Optional, outside the session:** the user can run the Topic 1 code on their own machine (section 2.5 shows how). It was run once while this file was written, and it worked.

## 0.9 End-of-session report (write it, do not only say it)

At "end session", or after rapid fire, **write** this report in the chat so the user can copy it into the repo tracker:

- **DAY 3 REPORT** — date
- **Warm-up (Day 2 recap):** __/4 correct
- **Scores:** Topic 1 (basic RAG) __/5 · Topic 2 (provider layer) __/5 · Topic 3 (chat API & streaming) __/5 · Rapid fire __/__ correct
- **CV keywords still weak:** …
- **Code drills:** basic RAG __/5 · Protocol + factory __/5 · async generator + SSE __/5
- **Lines of the RAG code they forgot or got wrong:** …
- **English phrases to practise (5):** …
- **Best answers today** (the user's own words, cleaned up): …
- **Re-ask tomorrow in the warm-up:** …

---

# PART 1 — Your CV entry and today's keywords

## 1.1 The four CV lines for Multi-Mind

Interviewers read these lines and ask about the words in bold.

1. Built a **multi-tenant RAG SaaS** that turns an organization's own documents into a support chatbot in minutes, embeddable on any website with a **single script tag** and answering only from uploaded sources with **page-level citations**.
2. Engineered the platform on **FastAPI**, Celery + Redis, Postgres, Qdrant, Clerk and Next.js, serving **token-streaming Groq/Gemini LLMs**, bge-small-en-v1.5 embeddings and a bge-reranker cross-encoder behind a **swappable provider factory**.
3. **Two-stage retrieval** reranks **top-40 candidates to top-6**, validated by **194 passing tests** covering **adversarial cross-org isolation**.
4. Enforced **per-org metering** with **100/2K/10K monthly message caps** and **token-bucket rate limiting at 20 req/min per key**.

Your **skills** section also lists **LangChain, LangGraph and LangSmith**. An interviewer will connect the two: *"You know LangChain. Why isn't it in this project?"*

## 1.2 What Day 3 covers from these lines

| ★ | Keyword | Topic today | Also see |
|---|---|---|---|
| ★ | swappable provider factory | 2 | — |
| | Groq / Gemini | 2 | Topic 3 (failover during a stream) |
| ★ | token-streaming | 3 | — |
| ★ | FastAPI | 3 | Day 1 section 2.8 (why FastAPI, short version) |
| ★ | LangChain / LangGraph / LangSmith ("why not?") | 2 | — |
| | (no keyword) basic RAG from memory | 1 | Day 6 live coding |

**Today's goal:** write basic RAG on a whiteboard in 10 minutes and talk while writing; explain how one `.env` line changes the model; follow one chat message from the widget to the last streamed word.

## 1.3 Day 2 in six sentences (the bridge to today)

1. **Ingestion** runs in a Celery worker: extract → chunk → embed → upsert, in **batches of 64**, with **deterministic point IDs** (UUIDv5), so a retry overwrites instead of duplicating (**idempotent**).
2. **Two-stage retrieval:** a **bi-encoder** (bge-small) finds the **top 40** fast (recall); a **cross-encoder** (**bge-reranker-base**) re-orders them and keeps the **top 6** (precision).
3. **bge-reranker-base** was chosen after measuring: v2-m3 took **11.4 s** for 7 chunks on CPU, base took **1.9 s**; the cost is English/Chinese only.
4. **Grounded prompt:** answer only from the context, cite every claim, never invent; if the answer isn't there, reply exactly **"I don't have that information."**
5. **No chunks → no LLM call:** the refusal is returned directly.
6. Each chunk's header in the prompt is its **citation string** (`[handbook.pdf p.12]`), so the model **copies** citations instead of inventing them. **Today you learn how that answer is streamed to the browser, and how the model behind it can be swapped.**

---

# PART 2 — Topic 1: Basic RAG from scratch (CORE)

## 2.1 Why this topic exists

The most common live-coding request for an AI Engineer is: **"Write a simple RAG pipeline."** The interviewer is not testing whether you remember library names. They are testing whether you understand **the four steps** and can explain each line while you type.

Your project's real pipeline is about 1,500 lines across many files. Nobody can write that on a whiteboard. So you learn a **whiteboard version**: about 30 lines, the same four steps, the same numbers (400 / 80, 40 → 6), and then you explain **what the real project adds** on top.

**The four steps (say them before you write anything):**

1. **Chunk** — cut the document into overlapping pieces.
2. **Embed + store** — turn every chunk into a vector, once.
3. **Retrieve** — embed the question, find the 40 nearest chunks, rerank, keep 6.
4. **Prompt + generate** — put the 6 chunks in a grounded prompt and call the LLM.

## 2.2 The whole code (learn it by heart)

> **Claude: do not read this aloud.** Describe it block by block using section 2.3.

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

**Memory trick — the shape of the file:** *two models, four blocks, two sorts.* Two models at the top (embedder, reranker). Four numbered blocks. Two `argsort` calls in `retrieve` (one for the vector scores, one for the rerank scores).

## 2.3 Line by line, in words (this is how you talk while writing)

**The two models (top of the file).**
- **`numpy`** (a Python library for fast maths on arrays of numbers) does the similarity maths.
- **`sentence-transformers`** (a library that loads embedding and reranking models from Hugging Face with one line) gives two classes:
  - `SentenceTransformer` loads **bge-small-en-v1.5**, the **bi-encoder**: text in, 384 numbers out.
  - `CrossEncoder` loads **bge-reranker-base**, the **cross-encoder**: a (question, chunk) pair in, one relevance score out.
- Both are loaded **once**, at the top, because loading a model takes seconds. Loading inside `retrieve` would pay that on every question.

**Block 1 — `chunk`.**
- `text.split()` turns the text into a list of words.
- `step = size - overlap` = 400 − 80 = **320**. Each window starts 320 words after the previous one, so neighbouring chunks share **80 words**.
- `range(0, len(words), step)` gives the start positions 0, 320, 640, …; `words[i:i + size]` takes 400 words from each start; `" ".join` turns them back into text.
- **Why overlap:** a fact that crosses a cut is complete in at least one chunk (Day 1).

**Block 2 — embed + store.**
- `embedder.encode(chunks, normalize_embeddings=True)` returns a numpy array of shape **(N, 384)**: one row per chunk.
- **`normalize_embeddings=True`** makes every vector length 1. Then the **dot product equals cosine similarity** (Day 1), so a plain matrix multiply gives cosine scores.
- This array is our "vector database": just a matrix in memory.

**Block 3 — `retrieve`.**
- Embed the question the same way. `[0]` takes the single row out, so `q` has shape (384,).
- **`index @ q`** is a matrix–vector multiply: (N, 384) times (384,) gives **N scores**, one cosine score per chunk.
- **`np.argsort(-scores)`** returns the chunk **positions** sorted by score, **highest first** (the minus sign flips the order, because `argsort` sorts smallest first). `[:candidates]` keeps the first **40**. Call it `wide`.
- `reranker.predict([...])` scores each (question, chunk) pair — **40 model passes**. It returns 40 scores, in the same order as `wide`.
- `np.argsort(-rerank_scores)[:top_k]` gives the best **6 positions inside the 40-list**. Call it `best`.
- **`chunks[wide[i]]`** — the most important detail in the file. `i` is a position in the 40-list; `wide[i]` turns it back into a position in the full chunk list. Writing `chunks[i]` instead returns the wrong chunks, **with no error**. This is the same "map back to the original" idea as the real reranker (Day 2, section 3.9).

**Block 4 — `answer`.**
- Builds the context: each chunk gets a header `[chunk 1]`, `[chunk 2]`, … and chunks are separated by a blank line.
- The prompt has the two grounding rules from Day 2: **answer only from the context and cite**, and **the exact refusal sentence**.
- **`llm` is passed in as a parameter**, not hard-coded. Any function that takes a prompt and returns text works: Gemini, Groq, or a fake for tests. **This is the provider idea from Topic 2, in one line.** Say so in the interview: *"I pass the model in, so I can swap it or fake it."*

## 2.4 The maths and the cost (say these if asked "what is the complexity?")

| Step | Cost | In words |
|---|---|---|
| Embedding the document | N model passes (done in batches) | Once per document. The slowest part of ingestion |
| `index @ q` | N × 384 multiplications | **Brute force**: every chunk is compared. Fine for thousands of chunks; for millions you need an index like **HNSW** (Day 1), which checks only about log N of them |
| `argsort` over N scores | N log N | Could be `np.argpartition` (about N) when you only need the top 40, not a full sort |
| Reranking | **40** cross-encoder passes | **Does not grow with N** (Day 2). Usually the slowest step per question on a CPU |
| The LLM call | One network call, seconds | The longest wait for the user. Streaming (Topic 3) hides it |

## 2.5 It was run, and it works (how to run it yourself)

While this file was being written, the code above was run once, exactly as written, on a small test file: a 935-word "handbook" with a returns-policy paragraph hidden in filler text.

- It produced **3 chunks** of **400, 400 and 295 words** (starts at word 0, 320 and 640).
- `index` had shape **(3, 384)**.
- For *"Can I return shoes I wore once?"*, the chunk containing *"Shoes that show signs of wear cannot be returned…"* came back **first**.
- `answer(...)` with a fake LLM (`llm=lambda p: p`, a function that just returns the prompt) printed a correct grounded prompt. **No API key is needed to test it this way.**

**To run it yourself (optional, outside the session):** save the code as `rag.py`, put any `handbook.txt` next to it, and run it with the project's Python, which already has `sentence-transformers` and both models downloaded:

```
"<repo>\backend\.venv\Scripts\python.exe" rag.py
```

Add one line at the end to see the result: `print(answer("Can I return worn shoes?", llm=lambda p: p))`.

## 2.6 What is wrong with the whiteboard version (say these before the interviewer does)

The code works, but it has real weaknesses. Naming them **unprompted** is what separates a strong candidate.

| # | Weakness | What actually happens | What the project does |
|---|---|---|---|
| 1 | **Counts words, not tokens** | English text is usually **more than one token per word**, so 400 words can be more than **512 tokens**. bge-small **silently cuts** everything after 512 tokens: the end of the chunk is not in its vector, with no error | Chunks are measured with the **embedder's own tokenizer** (400 tokens, limit 512) |
| 2 | **No query prefix** | bge was trained with an instruction in front of search queries (*"Represent this sentence for searching relevant passages: "*). Without it, retrieval is usually a little worse | `embed_query` adds the prefix; `embed_documents` does not (Day 1) |
| 3 | **The small last chunk** | With 720 words the starts are 0, 320 and 640. The last chunk (words 640–720) is **already fully inside** the second one (320–720): a duplicate that wastes a candidate place | A too-small last chunk is **merged** into the previous one (Day 1) |
| 4 | **Cuts every 400 words** | Cuts in the middle of a sentence or a table row | **Recursive splitting**: paragraph → line → sentence → clause → word |
| 5 | **`[chunk 1]` citations** | The customer can't check "chunk 1" | `[handbook.pdf p.12]`, copied by the model (Day 2) |
| 6 | **No tenant filter** | Everyone's chunks in one matrix; any user can get any chunk | Every Qdrant search **must** filter by `org_id` + `chatbot_id` |
| 7 | **In memory, rebuilt every run** | Restart = re-embed everything; one machine's RAM is the limit | **Qdrant**: stored on disk, HNSW index, survives restarts |
| 8 | **Blocking calls** | `encode` and `predict` are heavy CPU work. Inside an async web server they would **freeze every other request** | Run on a worker thread with `asyncio.to_thread` (Day 1; Day 4 in depth) |
| 9 | **No checks** | An empty file gives zero chunks; an empty question is accepted | Typed errors: `NoTextLayerError`, empty-question `ValueError`, and more |
| 10 | **Returns a whole string** | The user waits for the full answer | **Streams** tokens with SSE (Topic 3) |
| 11 | **No refusal shortcut** | Calls the LLM even when nothing relevant was found | **No chunks → no LLM call** (Day 2) |

## 2.7 What the real project adds (the table to say when asked "what is missing for production?")

| Whiteboard version | Real project | Why | Where |
|---|---|---|---|
| counts words | counts tokens with the model's own tokenizer | the model limit is in tokens | `core/chunking.py` |
| cuts every N words | recursive split on paragraphs and sentences | does not cut a fact in half | `core/chunking.py` |
| numpy array in memory | Qdrant with an HNSW index | fast on millions of vectors, survives restart | `core/vectorstore.py` |
| no filter | mandatory `org_id` + `chatbot_id` filter | tenant isolation | `core/vectorstore.py` |
| one big `encode` | batches of 64, embed and store together | flat memory, safe retry | `core/ingestion.py` |
| `[chunk 1]` | `[handbook.pdf p.12]` | a citation a human can check | `core/generation.py` |
| returns a string | streams tokens (SSE) | feels fast | `api/chat.py` |
| one model, hard-coded | provider factory + fallback | swap by config | `providers/factory.py` |
| no errors | typed errors, timeouts, logging | production | everywhere |

**Short spoken version:** *"The whiteboard version shows the idea. For production I'd count tokens instead of words, split on paragraph and sentence boundaries, store vectors in Qdrant with a mandatory tenant filter, embed in batches, cite file and page, stream the answer, put every model behind a provider interface with a fallback, and add typed errors and logging. All of those are in my project."*

## 2.8 "Where is the slowest step?" and "How would you test this?"

**Slowest step:**
- **At ingestion:** embedding every chunk. It grows with the document size.
- **Per question, on our side:** reranking 40 candidates on a CPU (40 cross-encoder passes).
- **Per question, overall:** the LLM call, which takes seconds. Streaming does not make it shorter, but the user starts reading after the first token.
- **Once per process:** loading the models (seconds).
- **Honest note:** in the real project the timing of the full 40-candidate rerank has **not been measured and written down yet**. The only measured numbers are Day 2's: 1.9 s for 7 chunks with base, on CPU. The code logs `rerank_ms` on every question, so measure before quoting.

**Testing:**
1. **`chunk` alone (unit test):** check the number of chunks, that each has at most 400 words, and that neighbours share exactly 80 words.
2. **Fake the LLM:** pass `llm=lambda p: p` and check the prompt contains the question, the chunks and the refusal rule. No network, no cost. *(This is why `llm` is a parameter.)*
3. **Fake the embedder:** a class whose `encode` returns fixed vectors, so `retrieve` can be tested without downloading a model.
4. **A known-answer test:** a document where you know which chunk answers a question; check it comes back first (that is what the run in 2.5 did).
5. **An evaluation set** for quality (Recall@k, MRR): Day 5.

## 2.9 How to talk while writing (the whiteboard script)

Practise this **out loud**. The goal is to never be silent for more than a few seconds.

1. *"I'll write the four steps: chunk, embed and store, retrieve with reranking, then a grounded prompt."*
2. *"I load two models once: bge-small as the bi-encoder, bge-reranker as the cross-encoder."*
3. *"Chunking: split into words, windows of 400 that step by 320, so neighbours overlap by 80. In production I'd count tokens, not words."*
4. *"I embed all chunks once, normalized, so a dot product is cosine similarity. This matrix is my in-memory vector store; in production it's Qdrant."*
5. *"Retrieve: embed the question, one matrix multiply gives a score per chunk, argsort descending, keep 40. The cross-encoder scores those 40 pairs, I sort again and keep 6. I map back through `wide`, so I return the right chunks."*
6. *"The prompt says answer only from the context, cite, and use one exact refusal sentence. I pass the LLM in as a function, so I can swap it or fake it in tests."*
7. *"What's missing for production: …"* (the table in 2.7).

## 2.10 Gotchas for Topic 1

1. **`chunks[i]` instead of `chunks[wide[i]]`** → wrong chunks, no error.
2. **`argsort(scores)` without the minus** → you keep the 40 **worst** chunks.
3. **Forgetting `normalize_embeddings=True`** → the dot product is no longer cosine; long chunks win just for being long.
4. **Loading the models inside `retrieve`** → seconds added to every question.
5. **`step = size`** (no overlap) → facts that cross a cut are lost. **`step = 0`** (overlap equal to size) → `range` raises an error. The project guards against both (Day 1's "two infinite-loop traps").
6. **Words vs tokens** → silent truncation at 512 tokens.
7. **Hard-coding the LLM call inside `answer`** → can't swap, can't test without a network.

---

# PART 3 — Topic 2: The provider layer (CORE)

## 3.1 The problem, as a story

It is a busy Monday. StepUp's chatbot runs on **Gemini's free tier**, and at 10 a.m. Gemini starts answering **"429 Too Many Requests"** (a rate limit). Without a plan, every visitor sees an error.

A month later, a big customer says: *"We pay for the Business plan; we want our bot to run on Claude."*

Both stories need the same thing: **the code that answers questions must not care which model it talks to.** That is the **provider layer**. On the CV it is **"swappable provider factory"**.

## 3.2 Three contracts (★ the heart of "swappable")

A **contract** (also called an **interface**) is a promised set of methods, separate from any one implementation. The project has three AI contracts, all in `providers/base.py`:

| Contract | Methods | What it promises | Real implementations |
|---|---|---|---|
| **`LLMProvider`** | `stream(system, messages, max_tokens)` | Yields the answer text piece by piece | **Gemini** (default), **Groq** (fallback), **Ollama** (local) |
| **`EmbeddingProvider`** | `embed_documents(texts)`, `embed_query(text)`, `count_tokens(text)`, plus `dimension` | Text → vectors; a separate method for queries (bge's prefix); counts tokens in *this* model's tokenizer | **bge_local** (bge-small) |
| **`RerankProvider`** | `rerank(query, docs, top_k)` | Returns (position, score) pairs, best first | **bge_local** (bge-reranker-base), **noop** |

Since Phase 6 there is a fourth, **`BillingProvider`** (Stripe), behind the same factory, so billing tests can use a fake with no network. It is Day 5 material; just know it exists.

**Stubs** (a slot is reserved, the method raises "not implemented"): the **Anthropic** and **OpenAI** LLMs, the **OpenAI** embedder and the **Cohere** reranker. They prove the contracts fit other vendors without changing `base.py`.

**Three design choices worth saying:**

1. **The LLM contract is stream-only.** One method, `stream`. A chat UI must show tokens as they arrive, and a full answer is easy to build from a stream (join the pieces), while a stream cannot be built from a full answer. One method also means one thing to implement for a new vendor.
2. **`Message(role, content)` is vendor-neutral.** Gemini calls the assistant role `"model"` and wants the system prompt in a separate config field; Groq wants the system prompt as the first message. **Translating to each vendor's shape is the provider file's private job**, never the caller's.
3. **The reranker returns positions, not texts.** So the caller can map each result back to its own chunk with its file and page (Day 2, section 3.9). Cohere's API happens to return the same (index, score) shape — a small sign the contract was drawn in the right place.

## 3.3 Protocol vs ABC: how Python expresses the contract

Python has two ways to write an interface:

| | `abc.ABC` (Abstract Base Class) | `typing.Protocol` (what we use) |
|---|---|---|
| Kind of typing | **Nominal**: a class counts only if it **inherits** from the base | **Structural**: a class counts if it **has the right methods** ("if it looks like a duck…") |
| Vendor file must import the interface? | Yes: `class GeminiLLM(LLMProvider)` | **No.** `gemini.py` never imports the Protocol |
| Missing method caught when? | At runtime, when you create the object | By the **type checker** (mypy / Pyright) before running; at runtime only when the method is called |

**Why Protocol here:** the dependency arrow points **one way**: business code → contract. Vendor files stay "leaves" that nothing else depends on. And a base class tends to become a place where "shared" vendor-specific code piles up.

**What Protocol gives up:** Python does **not** check a Protocol at runtime. The contracts are marked **`@runtime_checkable`**, which allows `isinstance(x, LLMProvider)`, but that only checks that the **method names exist**, not their arguments. So it's a smoke test, not real validation.

**Analogy:** a wall socket. It defines the shape of the plug, not the power station. Coal, solar or wind behind it; your lamp doesn't change.

**One exception to "vendors don't import base.py":** the **error classes**. Every provider imports them to translate its own errors into ours (next section).

## 3.4 One error family, with a `retryable` flag

Every vendor SDK has its own error types. If business code caught them directly, it would need a `try/except` for Google's errors, another for Groq's, another for each new vendor. Instead, **every provider translates** its SDK's errors into one small family, all children of **`ProviderError`**:

| Error | Example | `retryable` |
|---|---|---|
| `ProviderAuthError` | Wrong or missing API key (HTTP 401 / 403) | **No** — the key is wrong; another try won't fix it |
| `ProviderRateLimitError` | HTTP 429, quota exceeded. **The one that actually happens on free tiers** | **Yes** |
| `ProviderTimeoutError` | HTTP 408 / 504, or no answer in time | **Yes** |
| `ProviderUnavailableError` | 5xx, connection refused, model still loading; also any **unknown** error | **Yes** |
| `ProviderInvalidRequestError` | Other 4xx: prompt too long, bad model name | **No** — our bug; another provider would fail the same way |

- **Translation is by HTTP status code**, not by error message text, because status codes are a stable contract and message text changes between SDK versions.
- **The `retryable` flag is the whole reason fallback is easy** (section 3.9): the fallback code asks one question, *"is this retryable?"*, and never needs to know which vendor raised it.
- **An unknown error is treated as retryable**, because a temporary network problem is far more likely than a logic bug, and trying the backup is cheap.

## 3.5 The factory (★ CV keyword: swappable provider factory)

A **factory** is a function that decides **which concrete class to build** and returns something that satisfies the contract. Callers ask for "an LLM" and never write `GeminiLLM(...)` themselves.

How `providers/factory.py` works:

1. **A dict maps each name to a small builder function:** `"gemini" → _build_gemini`, `"groq" → _build_groq`, `"ollama" → _build_ollama`, and so on. One dict per contract.
2. **`get_llm()`** reads the name from settings (`LLM_PROVIDER` in `.env`), looks it up in the dict and calls the builder.
3. **The builder imports the vendor SDK *inside* itself.** Importing `sentence-transformers` loads all of **torch**: seconds of start-up and a lot of memory. A top-of-file import would charge that to every process — web, worker, CLI, tests — even when another provider is configured.
4. **Each instance is built once and cached** (`functools.cache`), keyed on the **resolved name**. The local embedder holds about **130 MB** of weights and the reranker about **1.1 GB** (rough sizes from the project's notes); building two copies would double that for nothing. Caching on the resolved name matters: `get_embedder()` and `get_embedder("bge_local")` must return the **same** object, not two.
5. **A missing key fails with the variable's name:** `GROQ_API_KEY is not set`. That error costs nothing and saves a support conversation.
6. **`available_llms()`** returns the dict's keys, so the list of valid names comes from one place. Today it is used by the CLI (`providers` command) and to **validate a bot's model override** (section 3.8). It was designed so a dashboard model list could be generated from it, but **no API endpoint exposes it to the dashboard yet** — don't claim the dashboard has a model dropdown.

**Why a dict and not `if/elif`?** The valid names become one readable table, adding a vendor is one line, and the list of options comes for free.

**Why not a plugin system that imports a module by name from a string?** More flexible and much worse: a typo becomes an import error at runtime, nothing can be searched, and editors can't follow it. *"The least dynamic mechanism that works is the right one."*

**Hard Rule #2 of the project:** **no vendor SDK is imported outside `app/providers/`.** The factory is what makes that rule possible, and it can be checked with a simple search of the code.

**Analogy:** a restaurant's order window. The waiter writes "one pasta" and passes it through; which cook makes it is the kitchen's business.

## 3.6 What "one line in `.env`" really means

**Switching Gemini to Groq:**

```
LLM_PROVIDER=groq
```

Restart, and every chat request is answered by Groq. **No code changes.** What makes that true:

- `config.py` declares `llm_provider` as a **`Literal`** of the five allowed names. A typo like `LLM_PROVIDER=grok` **fails at start-up**, not in the middle of a customer's chat.
- The **CLI deliberately has no `--llm` flag.** The claim is "swapping is one env var and zero code edits"; a convenience flag would let you show the swap without proving that property. `python -m app.cli providers` prints what is configured and what is available.
- The same works for the other two: `EMBEDDING_PROVIDER` and `RERANK_PROVIDER` (for example `RERANK_PROVIDER=noop` switches off reranking, Day 2).

**The defaults today:** `LLM_PROVIDER=gemini`, `LLM_FALLBACK_PROVIDER=groq`, `EMBEDDING_PROVIDER=bge_local`, `RERANK_PROVIDER=bge_local`.

| Provider | Model | Notes |
|---|---|---|
| **Gemini** (default) | `gemini-2.0-flash` | Free tier, fast. System prompt goes in a separate config field; assistant role is called `"model"` |
| **Groq** (fallback) | `llama-3.3-70b-versatile` | Free tier, OpenAI-style chat format; system prompt is the first message |
| **Ollama** (local) | `llama3.2` | Runs on your own machine, no network, no cost. Plain HTTP, no SDK. 300-second timeout, because a cold local model can take tens of seconds to load |

All three use **temperature 0.2**: the facts are in the context, so creative variation only lets the model drift away from them. (Remember Day 2: low temperature does **not** stop hallucination; it only reduces randomness.)

## 3.7 Why changing the embedder is NOT one line (a great follow-up)

Changing the **LLM** is free: it reads text and writes text. Changing the **embedder** is different:

- Vectors from two different models live in **different spaces**. A question embedded by model B compared with chunks embedded by model A gives meaningless scores, **even if both have 384 numbers**.
- Different models often have **different dimensions** (bge-small: 384; OpenAI's large model: 3,072). A Qdrant collection is created with **one fixed size** and rejects vectors of another size.
- So the **dimension is saved on each chatbot's row in Postgres**, and changing the embedder means **re-embedding every document** (Day 1, section 3.8).

**Say it like this:** *"The LLM is swappable at any time. The embedder is swappable for new bots, but an existing bot's documents must be re-embedded, because vectors from different models can't be compared."*

## 3.8 How to add a new LLM (★ the CV opener: "show me how you'd add one")

Steps, in order. **Notice that nothing in `core/` changes.**

1. **Write one file**, `providers/llm/<vendor>.py`, with a class that has a `name` and an `async def stream(system, messages, max_tokens)` that **yields** text. Import the vendor SDK **only here**, inside the methods.
2. **Translate the message shape**: where the system prompt goes, what the roles are called.
3. **Translate the errors** by HTTP status: 401/403 → auth, 429 → rate limit, 408/504 → timeout, other 4xx → invalid request, everything else → unavailable.
4. **Register it**: a `_build_<vendor>` function in `factory.py` that reads the key with `_require(...)`, and one line in the `_LLM_BUILDERS` dict.
5. **Config**: add the name to the `Literal` in `config.py`, add the key field, and add the key to **`.env.example`** (Hard Rule #1: no secrets in code).
6. **Dependency**: add the SDK to `pyproject.toml`.
7. **Test**: `python -m app.cli providers` shows it; `LLM_PROVIDER=<vendor>` and `python -m app.cli ask "..."` streams an answer; a unit test checks the error translation.

**The Anthropic stub is this checklist, half done.** Its file already lists the missing steps: add the SDK, write the streaming call (Anthropic takes the system prompt as a separate parameter, like Gemini), and translate errors the same way `groq_llm.py` does.

**A per-bot model choice (`resolve_llm` in `core/chat.py`).** A chatbot's settings can name a different LLM (for example, a premium customer on Claude). The name is **checked against the factory's list** first; an unknown name is **logged and ignored**, and the default is used. Without that check, a value written in a request body could choose which vendor we call. **Important:** a bot with its own chosen model gets **no automatic fallback**. Falling back from a model the customer chose (and pays for) to the free default would silently answer with a model they didn't ask for.

## 3.9 Gemini → Groq fallback (Groq / Gemini keyword)

**The CV says "Groq/Gemini". The truth is: Gemini is the default; Groq is the automatic fallback.** Say it in that order.

**`FallbackLLM`** (`providers/llm/fallback.py`) holds **two** providers and **is itself an `LLMProvider`**. Nothing above it (the generation code, the chat endpoint) can tell the difference between it and a single provider. That is **composition** (an object built from other objects), not inheritance, and it keeps failover **out of the business logic**.

**The two rules that decide whether to fail over:**

1. **Only before the first token.** If Gemini fails **before** sending anything, Groq answers the whole question. If Gemini fails **after** some words already reached the user, there is **no** fallback: the error ends the stream. Restarting on Groq would **splice two different answers** into one sentence. A cut-off answer can be asked again; a spliced one is confusing in a way the user can't diagnose.
2. **Only if `retryable` is true.** A rate limit, a timeout or a 5xx → try Groq. A wrong API key or an over-long prompt is **our** bug: retrying wastes Groq's quota and hides the misconfiguration behind an answer from the wrong model.

**Three more details:**

- **The log names the pair:** the provider's name is `gemini->groq`, so a log line says which pair was in use.
- **If both fail**, the error raised is Groq's, but it is **chained** to Gemini's (`raise ... from ...`), so whoever reads the error report sees that Gemini failed first.
- **The factory degrades quietly** in three cases and just uses Gemini alone: no fallback configured; the fallback is the same as the primary (falling back onto the outage you're escaping); or the fallback can't be built (usually no `GROQ_API_KEY`). In the last case it **logs a warning** instead of refusing to start, because refusing to start when the **backup** has no key would take down a service whose **main** model works fine.

**What it deliberately does not do:** no retry on the same provider, no **circuit breaker** (a switch that stops calling a failing service for a while), no health tracking. Each would help; each needs real traffic data first. A simple failover you can reason about at 3 a.m. beats a clever one with its own bugs.

**If asked about MATERIA's Ollama failover:** it is the same idea (try the main model; on failure, try the second). The details of MATERIA are not in this file; describe them in your own words.

## 3.10 Why everything goes through the factory: testability

Because business code depends only on the contracts, a test can pass in a **fake** that satisfies the same shape: a fake LLM that yields fixed words, a fake embedder that returns fixed vectors. The core pipeline is then tested **with no model downloaded, no network and no API key**. The factory also has `reset_provider_cache()` so tests that change provider settings don't accidentally reuse an object built by an earlier test.

## 3.11 The "why not a framework?" answers, short

| Alternative | Why not here |
|---|---|
| `if provider == "gemini": … elif …` inside business code | Every new vendor edits business code; Hard Rule #2 can't hold |
| A dependency-injection framework | Ours is three long-lived objects; a framework adds concepts without removing any |
| Creating the provider at import time (`llm = GeminiLLM()` at the top of a module) | Every process pays every vendor's import cost; tests can't swap it |
| LangChain | Section 3.12 |

## 3.12 "Your CV lists LangChain. Why isn't it in this project?" (★)

**The facts first:** this project uses **no** LangChain, LangGraph or LangSmith. The whole pipeline (chunking, retrieval, reranking, prompt, streaming, fallback) is written by hand behind the provider layer. Your skills section lists them because of **other** work — have one honest sentence ready about where you used them (this file doesn't know; tell the interviewer in your own words).

**What each one is (in one line):**
- **LangChain** — a Python framework with ready-made building blocks for LLM apps: document loaders, text splitters, vector-store wrappers, retrievers, prompt templates, model wrappers (including ready-made fallbacks), and a way to chain them.
- **LangGraph** — from the same team; builds **stateful, multi-step agent workflows** as a graph (steps, branches, loops, tool calls).
- **LangSmith** — a hosted tool for **tracing** (recording every step of every LLM call) and **evaluating** LLM apps.

**What LangChain would have given me:** faster first version, ready loaders and splitters, wrappers for Gemini, Groq and Qdrant, built-in fallbacks.

**What writing it myself gave me (say these four):**
1. **Control over the security rule.** Every Qdrant search **must** filter by `org_id` + `chatbot_id`, and in my code the search function **cannot be called without them** (they are required arguments). With a framework's retriever I'd have to make sure every path passes the filter; here an unfiltered search can't be written.
2. **Control over the prompt and the citations.** The exact refusal sentence, the citation header format, best chunk first, the 3,000-token budget — all of these are small, specific decisions I needed to own.
3. **Fewer hidden layers and fewer dependencies.** When something breaks, the stack trace is my code, and I don't depend on a fast-moving library's version changes.
4. **Easier testing and learning.** Every step has a typed contract I can fake. And as a learning project, I wanted to understand every step instead of calling one function.

**What it cost (say it honestly):** more code to write and maintain, and I wrote my own provider adapters and fallback instead of using ready ones.

**Why not LangGraph:** my chat path is a **straight line** (retrieve → rerank → prompt → stream). There are no tools, no loops, no agent decisions. A graph framework solves a problem I don't have.

**Why not LangSmith:** I use **structured logs** instead (timings for each step, time-to-first-token, refusals, which provider answered). LangSmith-style tracing and evaluation **would** be useful for the evaluation work I haven't done yet (Day 5), so I'd consider it there.

**When I *would* use LangChain:** a quick prototype, an app that needs many integrations, or an agent with tools (LangGraph).

**Tone:** never say "LangChain is bad". Say *"it was the wrong trade-off for this project, and here's why."*

## 3.13 Gotchas for Topic 2

1. **Caching on the unresolved name** → `None` and `"bge_local"` become two keys → the model is loaded twice, double memory, no error.
2. **Vendor imports at the top of `factory.py`** → every process loads torch, whichever provider is configured.
3. **Building a provider directly in `core/`** → skips the cache (duplicate weights) and breaks Hard Rule #2.
4. **Falling back after the first token** → two answers spliced into one.
5. **Falling back on a non-retryable error** → the wrong key is hidden, and Groq's quota is wasted.
6. **Trusting `isinstance` on a Protocol** → it checks method names only.
7. **An `async def` with `yield` is lazy** → its body runs only when the `async for` starts, so a `try/except` around the *call* catches nothing; wrap the loop. (The stubs keep an unreachable `yield` for exactly this reason: so they fail at the same moment a real provider would.)
8. **Changing the embedder without re-embedding** → meaningless scores or a dimension error.
9. **Letting a request body choose the provider** → a stranger chooses which paid API you call.

---

# PART 4 — Topic 3: The chat API and streaming (KNOW)

## 4.1 The problem, as a story

A StepUp visitor types *"Can I return worn shoes?"* An LLM answer takes a few seconds to finish. If the page shows nothing until the whole answer is ready, it **feels broken**, even though the total time is the same. If the first words appear almost at once and the rest flows in, it **feels fast**.

The number that decides how fast it feels is **TTFT, time to first token**: the time from the question to the first word on screen. **Token-streaming** (CV keyword) is how we make TTFT small: send the answer **piece by piece** as the model writes it.

## 4.2 FastAPI (★ CV keyword)

**FastAPI** is the Python web framework that serves every endpoint of the project. Why it fits:

| Feature | What it means | Where we use it |
|---|---|---|
| **Async** | One process serves many requests that are *waiting* (on Qdrant, on the LLM) at the same time | Every chat request spends most of its time waiting |
| **Type hints → validation** | You declare the request body as a class; FastAPI checks every request and returns **422** with a clear message if it's wrong | `ChatRequest`: `question` must be 1–**4,000** characters |
| **Pydantic** | The library behind that validation: classes with typed fields that check and convert data | `ChatRequest`, and `config.py` settings |
| **Dependencies (`Depends`)** | A function that runs before the endpoint, e.g. "check the bot key", and passes its result in | Auth on every router: `require_bot` (widget) and `require_org` (dashboard) |
| **`StreamingResponse`** | Sends the response body piece by piece from an async generator | The chat answer |
| **Automatic API docs** | An interactive page at `/docs`, generated from the code | Testing endpoints by hand |

**Why not the others:**
- **Flask:** no built-in async or validation; streaming many slow responses at once is harder.
- **Django:** large, with templates, admin and its own database layer we don't need; the frontend is a separate Next.js app.

**Security detail worth saying:** the chat request body has only three fields: `question`, `conversation_id` (optional) and `client_message_id` (optional). It has **no** `chatbot_id`, **no** `org_id`, **no** model, **no** prompt, **no** `top_k`. A visitor on a customer's website can choose their **question and nothing else**; everything else comes from the server.

## 4.3 Two chat routes, one pipeline

| Route | Who calls it | Credential | Rate limit identity |
|---|---|---|---|
| `POST /widget/chat` | The chat widget on a customer's website | **Public bot key** in the `X-Bot-Key` header | **Per key**, so one busy website can't slow down another's widget |
| `POST /api/bots/{id}/chat` | The dashboard's test chat ("playground") | **Clerk login token (JWT)** | Per organization (the dashboard has no bot key) |

**Why two routes instead of one that accepts either?** One route would have to **guess** which credential it's holding, and guessing the credential type is how authentication bugs are written. Here each route accepts exactly one kind. Both then call the **same** shared pipeline, so a message from the owner's test chat costs the same quota as one from a visitor (it costs us the same). (Day 4 covers Clerk and the bot key in depth.)

## 4.4 One chat turn, step by step (the order matters)

| # | Step | Where | Why here |
|---|---|---|---|
| 1 | **Authenticate**: get the org and bot from the key or token, on the server | router dependency | Never from the request body |
| 2 | **Rate limit** (token bucket, 20/min, burst 10, per key) | `api/chat.py` → Redis | The cheapest possible rejection of a flood. **429** if exceeded |
| 3 | **Find or create the conversation** | `api/chat.py` | A `conversation_id` from the body is checked against the org **and** bot; a wrong one quietly starts a new conversation and leaks nothing |
| 4 | **Idempotent replay**: same `client_message_id` already answered? Send the stored answer | `api/chat.py` | A retry costs no LLM call and is **not billed again** |
| 5 | **Reserve one message** from the monthly plan cap | `core/metering.py` | Claimed **before** the work. **429** with a friendly message if the plan is used up |
| 6 | **Load the last 6 messages** of the conversation | `api/chat.py` | For follow-up questions |
| 7 | **Close the database session** | `api/chat.py` | Generation takes seconds; holding a database connection that long would run out of connections with about twenty users chatting at once |
| 8 | **Start streaming**: `meta`, then `token` frames | `run_turn` in `core/chat.py` | See 4.5–4.6 |
| 9 | **Save** the question and the answer (with citations and timings) in a new short session, then send `done` | `api/chat.py` | A save failure is logged, not shown: the user already has their answer |
| 10 | **On failure, refund** the reserved message and send an `error` frame | `api/chat.py` | The customer is not charged for an answer they never got |

**The rule behind the order:** steps 2–5 happen **before** the first byte is sent. Once a stream has started, the **200 status code is already sent**; a later problem can only be an `error` frame inside the stream. So anything that deserves a real status code (429 rate limit, 429 plan limit, 401 bad key) must be decided **first**. And steps 2 and 4 come **before** step 5 so that a rejected or replayed request never uses up quota.

**Database calls in an async endpoint:** SQLAlchemy's session is **blocking**. A blocking call on the event loop freezes every other request, so every database call is wrapped in `run_in_threadpool` (it runs on a worker thread). Day 4 covers async in depth.

## 4.5 Inside `run_turn` (`core/chat.py`, key ideas)

`run_turn` is **the thing that must be fast**: question in, streamed answer out.

1. **Check the question:** empty → error; longer than **4,000 characters** → error (it is embedded, and bge silently truncates past 512 tokens).
2. **Trim the history** to the **last 6 messages** (`CHAT_HISTORY_MESSAGES`, = 3 question–answer pairs). History is sent again on **every** request, so an unlimited history would grow the prompt, the time and the cost forever.
3. **Fix short follow-ups** before searching (section 4.8).
4. **Retrieve** (Day 2): embed → top 40 → rerank → top 6, with the tenant filter.
5. **Choose the LLM**: the bot's own choice if valid, else the default with fallback (section 3.8).
6. **Stream the answer** (`stream_answer`, Day 2): each piece is passed on **immediately** as a `TokenChunk`. The time of the first piece is recorded → **TTFT**.
7. **At the end:** join the pieces, estimate tokens, measure total time, and check **`is_refusal`**. On a refusal, **clear the citations** (showing sources under "I don't have that information" would be a lie).
8. **Yield one final `TurnCompleted`** with everything the caller must save: answer, citations, provider, chunk count, token estimates, total time, TTFT, refused or not.

**Three design choices:**
- **It never touches the database.** The database work belongs to `api/chat.py`. This keeps blocking calls out of the streaming path and lets the pipeline be tested with two fakes and no database.
- **It yields typed events, not plain strings.** The caller needs more than text: when the first token came, what was cited, how long it took. So the stream is many `TokenChunk`s and then one `TurnCompleted`.
- **Errors are raised, not yielded.** The caller holds the quota reservation that must be refunded and the response that must carry an `error` frame; hiding the error here would leave those decisions to someone who doesn't know anything failed.

## 4.6 Server-Sent Events, SSE (★ CV keyword: token-streaming)

**SSE** is a simple, standard way for a server to **push a stream of messages to the browser over a normal HTTP response**. The server keeps the response open and writes small text **frames**. It is **one-way**: server → browser.

**One frame looks like this:**

```
event: token
data: {"text":"Worn shoes "}

```

A frame is a line `event: <name>`, a line `data: <payload>`, and then **a blank line, which ends the frame**. (Do not read this aloud; say "a name line, a data line, and a blank line that ends the frame".)

**Our four event types, always in this order:**

| Event | When | Carries |
|---|---|---|
| `meta` | **Immediately**, before any model work | Conversation ID, bot ID, the org's usage — so if the connection drops mid-answer, the widget already knows which conversation to continue |
| `token` | Once per piece of the answer, as it arrives | `{"text": "..."}` |
| `done` | Once, at the end | Citations, refused or not, provider, total time, TTFT, message ID |
| `error` | **Instead of** `done`, if something failed | A stable error code (`provider_unavailable`, `provider_error`, `search_unavailable`, `bad_request`) and a readable message |

**Three details that make it work in production:**
1. **Every payload is JSON.** The blank line ends a frame, so an answer piece that contains a blank line would otherwise end the frame early and split one token into two events. JSON encodes line breaks safely.
2. **`Cache-Control: no-cache`** — otherwise a shared proxy could serve one user's answer to another.
3. **`X-Accel-Buffering: no`** — nginx (a common web server in front of apps) **buffers** responses by default: it would hold the whole answer and send it at the end, turning streaming into a slow normal response. This header turns that off.

**How the widget reads the stream:** browsers have a built-in SSE reader called **`EventSource`**, but it can only send **GET** requests and **cannot set headers**. Our chat is a **POST** (the question is in the body) and the bot key is a **header**. So the widget uses **`fetch()`** and reads the response body piece by piece, then splits the frames on the blank line itself — about fifteen lines of JavaScript. Every piece of text is written with `textContent`, never as HTML, so a document containing a `<script>` tag can't run code on a customer's website.

## 4.7 Why SSE and not WebSockets (likely question)

| Option | What it is | Why not here |
|---|---|---|
| **SSE (ours)** | One-way stream over a normal HTTP response | — Our traffic is one-way: question in (one request), answer out (a stream) |
| **WebSockets** | A permanent **two-way** connection | Needed when both sides talk all the time (live collaboration, voice). For us it adds an "upgrade" handshake that some proxies and company networks break, plus reconnection logic to write ourselves |
| **Long polling** | The browser asks, the server holds the request until there is news | Gives **no partial output**: the answer still arrives all at once |
| **NDJSON** (one JSON object per line) | Another streaming format, used by Ollama's API | Works fine, but SSE gives **named events** (`meta`, `token`, `done`, `error`) as a standard format, and it's easy to watch with `curl` |

**Honest nuance:** because the widget uses `fetch` and not `EventSource`, we **don't** get EventSource's automatic reconnection. Recovery from a dropped connection relies on `client_message_id` (section 4.9).

## 4.8 Follow-up questions and history

**The problem.** Turn 1: *"What is the return policy for sneakers?"* Turn 2: *"And the price?"* To a human that's clear. To the embedding model, *"And the price?"* has no subject: its vector lands near anything about prices.

**The fix (a simple rule, `build_retrieval_query`):** if the new question has **8 words or fewer** and there is history, the **previous user question is put in front of it** before searching: *"What is the return policy for sneakers? And the price?"*. Longer questions are left alone: they usually carry their own subject, and adding the old question would dilute the words the search should match.

**Why a rule and not asking the LLM to rewrite the question?** An LLM rewrite is better, but it adds a **second model call** to every follow-up, on the path that must be fast, on a free tier with a request limit. The rule costs nothing, helps the common case, and when it's wrong the search is only a little noisier, not wrong. Upgrading later changes only this one function.

**Two different uses of history:**
- **For searching:** only the rewritten query (above).
- **For answering:** the last **6 messages** are sent to the LLM between the system message and the new question, so the model understands what "it" or "that" refers to.

## 4.9 When things go wrong during a chat

| Situation | What happens | Quota |
|---|---|---|
| Rate limit or plan cap hit | **429** before streaming, with a friendly message the widget shows | Not used |
| Gemini fails **before** the first token, retryable | **Groq answers** the whole question (section 3.9) | Used (an answer was given) |
| The LLM fails **after** some tokens | Stream ends with an `error` frame; the partial answer stays on screen | **Refunded** |
| Qdrant down, provider error, bad input | `error` frame | **Refunded** |
| **The visitor closes the page mid-answer** | The server sees the disconnect (`CancelledError`) and stops | **Not** refunded: the work was done, and refunding would let anyone get free answers by disconnecting just before the end |
| The connection drops and the client **retries with the same `client_message_id`** | The stored answer is **replayed** in one `token` frame; no LLM call | **Not charged again** |

**Idempotency again (Day 2 idea, new place):** `client_message_id` is an ID the client creates for each question. It is saved on the answer row, with a **unique constraint** on (conversation, `client_message_id`), so even two retries racing each other produce **one** stored answer. **Honest limit:** the widget creates this ID for every question, but it does **not retry automatically** yet; a visitor who presses send again creates a new question with a new ID.

## 4.10 An async generator, in one paragraph

Every streaming function in this path (`provider.stream`, `stream_answer`, `run_turn`, `_chat_stream`) is an **async generator**: an `async def` function that contains `yield`. It produces values one at a time, and between them it can `await` (wait for the network) without blocking other requests. They are **chained**: the provider yields text → `stream_answer` passes it on → `run_turn` wraps it as `TokenChunk` → `_chat_stream` turns it into an SSE frame → FastAPI's `StreamingResponse` sends it. **One trap:** an async generator's body doesn't run until someone loops over it, so errors appear at the `async for`, not at the call. (Day 4 explains async/await and the event loop fully.)

## 4.11 TTFT and latency: what is measured

- `run_turn` measures **TTFT** (question received → first token) and **total latency**, with `perf_counter` (a clock that only moves forward, so a system-clock change can't produce a negative time).
- Both are **logged**, **sent in the `done` frame**, and **saved** with the answer.
- **Honest:** no TTFT or latency numbers have been recorded and written down for this project yet. If asked for a number, say: *"I log TTFT and total latency on every turn; I'd quote the p50 and p95 from those logs. I haven't collected a benchmark yet."*

## 4.12 Gotchas for Topic 3

1. **Raw text in `data:`** → a blank line in the answer splits a frame. (Ours: JSON.)
2. **No `X-Accel-Buffering: no`** behind nginx → it streams in development and arrives in one lump in production.
3. **Deciding a 429 after streaming started** → impossible; the 200 is already sent.
4. **Holding a database connection while streaming** → the connection pool runs out under load.
5. **Blocking database calls on the event loop** → every request freezes. (Ours: `run_in_threadpool`.)
6. **Reserving quota before the rate limit or the replay check** → customers pay for messages they never sent.
7. **Refunding on client disconnect** → free answers for anyone who closes the tab at the last second.
8. **Unlimited history** → the prompt, the time and the cost grow with every message.
9. **Writing LLM output with `innerHTML`** → a hostile document can run JavaScript on a customer's site. (Ours: `textContent`.)
10. **Using `EventSource` for a POST with a header** → it can't; use `fetch` and parse frames.

---

# PART 5 — Interview question bank (questions only)

> **Claude:** ask from here. The first question of each topic is the **CV opener**. Choose the others so that every ★ keyword is covered. "Follow-ups" are suggestions; base the real follow-up on what the user actually said. Model answers are in Part 6, with the same numbers.

## 5.0 Warm-up — Day 2 recap (5 minutes, before Topic 1)

Ask all four, one at a time. Short feedback only (score, one fix, move on). Answers in Part 6.0.

| # | Question |
|---|---|
| W1 | "Why two-stage retrieval? Which stage is for recall and which for precision?" |
| W2 | "Which reranker runs in your project, and why not bge-reranker-v2-m3?" |
| W3 | "What happens if retrieval finds no chunks at all?" |
| W4 | "Ingestion crashes after half the batches and runs again. Why don't you get duplicate chunks?" |

## 5.1 Topic 1 — Basic RAG from scratch

| # | Question | ★ Keyword | Likely follow-ups |
|---|---|---|---|
| **1.1** | **Opener:** "Write a simple RAG pipeline, and talk me through it while you write." (This is the code drill: Part 7, Drill 1.) | — | "Why two models?" · "Why normalize the embeddings?" |
| 1.2 | "What is missing in this code for production?" | — | "Which of those did you build in Multi-Mind?" |
| 1.3 | "Where is the slowest step?" | — | "How would you make it faster?" |
| 1.4 | "How would you test this code?" | — | "How do you test without calling a paid API?" |
| 1.5 | "Why `chunks[wide[i]]` and not `chunks[i]`?" | — | "What would the user see if you got it wrong?" |
| 1.6 | "You count words. What goes wrong?" | — | "How does your project count?" |
| 1.7 | "What is the complexity of your search? What changes with a million chunks?" | — | "Why is reranking cost independent of N?" |
| 1.8 | "Why is `llm` a parameter of `answer`?" | — | (leads into Topic 2) |

## 5.2 Topic 2 — The provider layer

| # | Question | ★ Keyword | Likely follow-ups |
|---|---|---|---|
| **2.1** | **CV opener:** "Your CV says *swappable provider factory*. Show me how you would add a new LLM." | swappable provider factory | "What in your business code changes?" · "How do you test it?" |
| 2.2 | "What is a Protocol in Python? Why not an abstract base class?" | swappable provider factory | "Does Python check a Protocol at runtime?" |
| **2.3** | **CV opener for the LLMs:** "Your CV says *Groq/Gemini*. What happens if Gemini is down?" | Groq / Gemini | "What if Gemini fails halfway through an answer?" · "What if the API key is wrong?" |
| **2.4** | **Skills opener:** "Your skills list LangChain, LangGraph and LangSmith. Why isn't LangChain in this project?" | LangChain / LangGraph / LangSmith | "Where would LangSmith have helped?" · "When would you use LangChain?" |
| 2.5 | "Why does the factory cache the providers? What can go wrong with the cache?" | swappable provider factory | "Why import the SDK inside the builder?" |
| 2.6 | "Can you swap the embedding model as easily as the LLM?" | swappable provider factory | "What does re-embedding involve?" |
| 2.7 | "How do your providers report errors?" | — | "Why translate by status code and not by message?" |
| 2.8 | "Your CV says it supports several models. Can I run it on Claude today?" | swappable provider factory | "What is a stub, and why commit one?" |
| 2.9 | "A premium customer wants their own model. How does that work, and do they get fallback?" | — | "Why no fallback for them?" |

## 5.3 Topic 3 — The chat API and streaming

| # | Question | ★ Keyword | Likely follow-ups |
|---|---|---|---|
| **3.1** | **CV opener:** "Your CV says *token-streaming*. How does streaming work, end to end?" | token-streaming | "What is TTFT?" · "What does a frame look like?" |
| **3.2** | **CV opener for the framework:** "Why FastAPI and not Flask or Django?" | FastAPI | "What does Pydantic do for you?" · "What is `Depends`?" |
| 3.3 | "SSE versus WebSockets: why SSE?" | token-streaming | "Do you use EventSource in the browser?" |
| 3.4 | "Walk me through one chat request, from the widget to the saved answer." | FastAPI, token-streaming | "Why is the rate limit before the quota?" |
| 3.5 | "How do you report an error after streaming has started?" | token-streaming | "Is the message refunded?" · "What if the user closes the tab?" |
| 3.6 | "How do you handle a follow-up like 'and the price?'" | — | "Why not let the LLM rewrite the question?" |
| 3.7 | "The client's connection drops. They send the same question again. What happens?" | — | "What does idempotent mean here?" |
| 3.8 | "You stream from an async function, but your database is blocking. How do you handle that?" | FastAPI | "Why close the DB session before streaming?" |

## 5.4 Rapid fire (10 minutes, short answers, ★ first)

1. Name the three AI provider contracts.
2. What is the default LLM, and what is the fallback?
3. Which line in `.env` switches the LLM to Groq?
4. Two rules that decide whether to fall back?
5. Which error types are retryable?
6. Protocol or ABC in your project? One reason.
7. Why are vendor SDK imports inside the builder functions?
8. Which providers are stubs?
9. Does the project use LangChain?
10. What is SSE, in one sentence?
11. Your four SSE event types, in order?
12. Why is every SSE payload JSON?
13. What does `X-Accel-Buffering: no` prevent?
14. Why doesn't the widget use `EventSource`?
15. How many earlier messages are sent to the LLM?
16. How short must a question be to count as a follow-up?
17. Maximum question length?
18. What is TTFT?
19. The two numbers inside the whiteboard `chunk` function, and the step?
20. In the whiteboard code, why `normalize_embeddings=True`?

---

# PART 6 — Model answers

> **Read these only after you have answered.** They are written to be **spoken**: first person, plain English, about 30–60 seconds each. Don't memorise word for word; remember the **order of ideas**.

## 6.0 Warm-up answers (Day 2 recap)

**W1 —** "Because the fast model and the accurate model are good at different things. Stage one is vector search with a bi-encoder: chunk vectors are computed at ingestion, so finding the 40 nearest is fast. That's for recall: get the right chunk somewhere in the 40. Stage two is a cross-encoder that reads the question and each chunk together. It's accurate but slow, so I only run it on those 40, and keep the best 6. That's for precision."

**W2 —** "bge-reranker-base. My plan said v2-m3 because it's multilingual, but on CPU it took 11.4 seconds to score 7 chunks, on every question. Base did the same in 1.9 seconds, about six times faster. The cost is that base is English and Chinese only."

**W3 —** "Retrieval returns an empty list, which is a normal answer, not an error. The generation step sees no chunks and returns 'I don't have that information' directly, without calling the LLM. It saves a paid call and guarantees the exact refusal sentence."

**W4 —** "Point IDs are deterministic: a UUID version 5 computed from the org, the bot, the document and the chunk number. The re-run produces the same IDs, so the upsert overwrites the points from the first run instead of adding copies. That's what makes the retry idempotent."

## 6.1 Topic 1 answers

**1.1 — Write a simple RAG pipeline.** The answer is the code in Part 7, Drill 1, plus the whiteboard script in section 2.9. Score it with the Drill 1 checklist.

**1.2 — What is missing for production?**
> "Quite a lot, and my project has each of these. I count words, but the model's limit is in tokens, so I'd use the embedder's own tokenizer. I cut every 400 words; I'd split on paragraphs and sentences instead. The vectors live in a numpy array in memory; I'd use a vector database like Qdrant with an HNSW index, which survives restarts and scales. There's no tenant filter; in a multi-tenant system every search must filter by organization and bot. I'd embed in batches so memory stays flat and a crash is safe to retry. Citations should be file and page, not chunk numbers. The answer should stream. And the model should sit behind a provider interface with a fallback, with typed errors and logging."

*Follow-up — "Which one matters most?"* → "The tenant filter. The others make it worse or slower; a missing filter leaks one customer's data to another."

**1.3 — Slowest step?**
> "At ingestion, embedding every chunk, which grows with the document. Per question on my side, the reranker, because it runs the cross-encoder once per candidate, 40 times, on a CPU. Overall, the LLM call is the longest wait, which is why I stream it. And loading the models takes seconds, so I do it once at start-up. To speed things up: a GPU for the models, fewer candidates if the evaluation shows recall allows it, and streaming to cut the perceived wait."

**1.4 — How would you test it?**
> "First, unit tests for the chunker: number of chunks, maximum size, and that neighbours overlap by exactly 80 words. Second, I don't call a real LLM in tests: `answer` takes the LLM as a parameter, so I pass a fake function and check the prompt contains the question, the chunks and the refusal rule. Third, a fake embedder with fixed vectors so retrieval runs without downloading a model. Fourth, a known-answer test: a document where I know which chunk answers a question, and I check it comes back first. For real quality I'd build an evaluation set and measure Recall@k and MRR."

**1.5 — `chunks[wide[i]]`.**
> "`best` holds positions inside the 40-candidate list, not inside the full chunk list. `wide[i]` turns a candidate position back into the chunk's real position. If I wrote `chunks[i]`, I'd return the first few chunks of the document, not the best ones, and there would be no error: the answer would just be grounded in the wrong text. My real reranker has the same rule: it returns positions, and retrieval maps them back to the original hits so the file and page stay correct."

**1.6 — Counting words.**
> "The embedding model's limit is 512 tokens, not words, and English is usually more than one token per word. So a 400-word chunk can be over 512 tokens, and bge silently cuts the end: the last part of the chunk isn't in its vector, and there's no error. In my project I count tokens with the embedder's own tokenizer, with chunks of 400 tokens, leaving room under 512."

**1.7 — Complexity.**
> "My search is brute force: one matrix multiply compares the question with every chunk, so it's N times 384, then a sort, N log N. That's fine for thousands of chunks. For a million, I'd use an approximate index like HNSW, which is what Qdrant does: it checks roughly log N vectors. The reranking cost doesn't depend on N at all: it's always 40 cross-encoder passes, whatever the collection size."

**1.8 — Why is `llm` a parameter?**
> "So the function doesn't depend on one vendor. I can pass Gemini, Groq, a local model, or a fake for tests, without changing `answer`. That's the same idea as my provider layer, in one line: business code depends on a shape, not on a vendor."

## 6.2 Topic 2 answers

**2.1 — Add a new LLM.**
> "I write one file in `providers/llm` with a class that has a `name` and an async `stream` method that yields text. Inside it, I import the vendor's SDK, translate our messages into the vendor's format, and translate the vendor's errors into our error types by HTTP status: auth, rate limit, timeout, invalid request, or unavailable. Then I add a small builder function in the factory and one line in its dictionary, add the name to the allowed values in the config, the API key to `.env.example`, and the SDK to the dependencies. Then `LLM_PROVIDER` equals the new name in `.env`. Nothing in the business code changes, because it only knows the contract. I'd test it with the CLI and a unit test for the error translation. My Anthropic stub is exactly this checklist, half done."

*Follow-up — "What in your business code changes?"* → "Nothing. `core/` imports the contract and calls `get_llm()`. The only files touched are the new provider, the factory's dictionary, the config and the dependency list."

**2.2 — Protocol vs ABC.**
> "Both describe an interface. An abstract base class is nominal: a class counts only if it inherits from it, so the vendor file has to import the base. A Protocol is structural: any class with the right methods counts, without inheriting. I used Protocol so the dependency points one way: business code depends on the contract, and the vendor files don't depend on anything above them. The trade-off is that Python doesn't enforce a Protocol at runtime; the type checker does. `runtime_checkable` allows `isinstance`, but it only checks method names, so I treat it as a smoke test."

**2.3 — Gemini is down.**
> "Gemini is my default, and Groq is the automatic fallback. Every provider translates its errors into my own error types, and each type has a `retryable` flag. If Gemini fails with a retryable error, like a 429 rate limit, a timeout or a 5xx, before it has sent any token, the fallback wrapper sends the same request to Groq, and the user just gets the answer. Two rules: only before the first token, because after that I'd splice two different answers together, so the stream ends with an error instead; and only for retryable errors, because a wrong key or an over-long prompt is my bug, and retrying would waste Groq's quota and hide the problem. If both fail, the error is chained, so the logs show Gemini failed first."

*Follow-up — "Why not retry Gemini first?"* → "I could, but on a free-tier rate limit, retrying the same provider right away usually fails again. Switching providers is the faster recovery. Same-provider retries with backoff, or a circuit breaker, are next steps once I have traffic data."

**2.4 — Why not LangChain?**
> "This project doesn't use LangChain, LangGraph or LangSmith. I wrote the pipeline by hand behind my own provider layer, on purpose. LangChain would have given me a faster first version, with ready loaders, splitters, model wrappers and even fallbacks. But I wanted full control of three things: the tenant filter, which in my code can't be skipped because the search function requires the org and bot IDs; the prompt and citation format; and the error types for fallback. I also get fewer hidden layers, fewer dependencies, and every step is easy to fake in tests. And since it's a learning project, I wanted to understand every step. The cost was more code to write. LangGraph solves multi-step agent workflows, and my chat path is a straight line with no tools. LangSmith would actually help with evaluation, which is my next step; today I use structured logs with timings instead. I'd use LangChain for a quick prototype or an app with many integrations."

*Follow-up — "Where did you use it?"* → (The user's own answer from another project. Not in this file.)

**2.5 — Why cache?**
> "The local embedder and reranker hold model weights in memory, roughly 130 megabytes and over a gigabyte. Building two copies doubles the memory for nothing. So each provider is built once per process and cached. The trap is caching on the wrong key: if I cached on the raw argument, `get_embedder()` with no name and `get_embedder('bge_local')` would be two keys and load the model twice, with no error. So I resolve the name first and cache on the resolved name. And the SDK import is inside each builder, so a process doesn't pay for torch unless it actually uses a local model."

**2.6 — Swap the embedder?**
> "Not as easily. The LLM reads text and writes text, so it can change any time. Vectors from two different embedding models aren't comparable, even with the same dimension, and often the dimension differs too: 384 for bge-small, 3,072 for OpenAI's large model. A Qdrant collection has a fixed vector size. So I store each bot's dimension in Postgres, and changing the embedder means re-embedding that bot's documents."

**2.7 — Errors.**
> "Every provider translates its SDK's errors into one small family: auth, rate limit, timeout, unavailable and invalid request, all children of ProviderError, each with a `retryable` flag. The mapping is by HTTP status code, because status codes are stable and SDK message text changes between versions. Unknown errors become 'unavailable' and retryable, because a network problem is more likely than a bug. The API layer then maps one small set of errors to responses, and the fallback only checks `retryable`."

**2.8 — Claude today?**
> "Not today. The Anthropic slot exists: the config value, the factory entry and a stub class. But its stream method raises 'not implemented', and the SDK isn't installed. Today three LLMs really work: Gemini, Groq and Ollama locally. I committed the stub because it proved my contract fits a third vendor without changing it, and it turns adding Claude into filling in one file."

**2.9 — Per-customer model.**
> "Each chatbot can have a model override in its settings, which only the owner can change through an authenticated endpoint. Before using it, I check it against the factory's list of names; an unknown value is logged and ignored, so a typo can't take a bot offline and a request can't choose a vendor. Those bots don't get automatic fallback, on purpose: falling back from the premium model they chose to the free default would silently answer with a model they're not paying for."

## 6.3 Topic 3 answers

**3.1 — How streaming works.**
> "The LLM provider is an async generator that yields text as the model produces it. That passes up through my pipeline: the generation step passes each piece on, the chat orchestrator wraps it as a token event and records when the first one arrived, and the API layer turns each event into a Server-Sent Events frame. FastAPI's StreamingResponse sends each frame immediately. The order is: a `meta` frame first with the conversation ID, then one `token` frame per piece, then a `done` frame with the citations and timings, or an `error` frame. In the browser, the widget reads the response with fetch and appends each token to the message. The point is time to first token: the user starts reading almost at once instead of waiting for the full answer."

*Follow-up — "What's in a frame?"* → "An `event:` line with the name, a `data:` line with a JSON payload, and a blank line that ends the frame. I JSON-encode every payload, because a blank line inside the answer text would otherwise end the frame early."

**3.2 — Why FastAPI?**
> "Three reasons. It's async, and a chat request spends most of its time waiting on Qdrant and the LLM, so one process can serve many of them at once. Type hints plus Pydantic give automatic validation: my chat request is a class, and a bad request gets a 422 before my code runs. And it has dependencies, which I use for authentication on every router, and StreamingResponse for the answer. I also get API docs for free. Flask has no built-in async or validation, and Django brings templates, an admin and an ORM I don't need, because my frontend is a separate Next.js app."

*Follow-up — "What is `Depends`?"* → "A function FastAPI runs before the endpoint, passing its result in. I put the auth check as a router-level dependency, so any endpoint added to that router is authenticated even if its author forgets."

**3.3 — SSE vs WebSockets.**
> "My traffic is one-way: one question in, a stream of tokens out. SSE does exactly that over a normal HTTP response, so it works through proxies and is easy to test with curl. WebSockets give a permanent two-way connection, which I'd need for live collaboration or voice, but they add an upgrade handshake that some proxies break and reconnection logic I'd write myself. One honest detail: the browser's EventSource only does GET and can't set headers, and my chat is a POST with the bot key in a header, so my widget reads the stream with fetch and parses the frames itself."

**3.4 — One chat request.**
> "The widget POSTs the question with the bot key header. First, authentication: the server finds the org and bot from the key, never from the body. Then the rate limit, a token bucket at 20 per minute per key. Then I find or create the conversation, checking the ID belongs to that org and bot. If the same client message ID was already answered, I replay the stored answer. Otherwise I reserve one message from the monthly plan cap, load the last six messages, and close the database session. All of that happens before the first byte, so a 429 is still possible. Then streaming: a meta frame, then retrieval, reranking and the LLM, with token frames as they come. At the end I save the question and answer with citations and timings and send the done frame. If anything fails, the reserved message is refunded and an error frame is sent."

*Follow-up — "Why the rate limit before the quota?"* → "So a rejected request never uses up quota. Same for the replay check: a retry shouldn't be billed twice."

**3.5 — Error after streaming started.**
> "Once the first byte is sent, the 200 status is already gone, so I can't change it. That's why everything that deserves a real status code, like a rate limit or plan limit, is checked before streaming. After that, failures become an `error` event in the stream, with a stable error code and a readable message. The reserved message is refunded, because the customer didn't get an answer. If the user just closes the tab, I don't refund: the tokens were generated, and otherwise disconnecting would be a way to get free answers."

**3.6 — Follow-ups.**
> "A short follow-up like 'and the price?' has no subject, so its embedding would match anything about prices. So if the new question is 8 words or fewer and there's history, I put the previous user question in front of it before searching. Longer questions are left alone. Separately, the last six messages are sent to the LLM so it understands the conversation. The textbook fix is to let the LLM rewrite the question, but that adds a second model call to every follow-up on a free tier. The rule costs nothing, and upgrading later changes one function."

**3.7 — Same question sent again.**
> "Each question carries a client message ID that the client generates. It's saved on the answer, with a unique constraint per conversation. If a retry arrives with the same ID, I replay the stored answer: no LLM call, and it's not billed again. Even if two retries race, the unique constraint keeps one answer. That makes the chat endpoint idempotent. Honest limit: my widget generates the ID, but it doesn't retry automatically yet."

**3.8 — Blocking DB in async code.**
> "SQLAlchemy's session is blocking, and a blocking call on the event loop freezes every other request. So every database call in the chat endpoint runs through `run_in_threadpool`, on a worker thread. I also close the request's database session before streaming starts, because generation takes seconds, and holding a pooled connection that long would run out of connections with only a few dozen users. The final save opens a new short session."

## 6.4 Rapid-fire answers

1. `LLMProvider`, `EmbeddingProvider`, `RerankProvider`.
2. Gemini (`gemini-2.0-flash`) is the default; Groq (`llama-3.3-70b-versatile`) is the fallback.
3. `LLM_PROVIDER=groq`.
4. Only before the first token; only if the error is retryable.
5. Rate limit, timeout, unavailable (and any unknown error). Not auth, not invalid request.
6. Protocol: vendor files don't need to import or inherit the contract, so the dependency points one way.
7. So a process only loads a vendor's library (torch, for the local models) if it actually builds that provider.
8. Anthropic LLM, OpenAI LLM, OpenAI embedder, Cohere reranker.
9. No: no LangChain, LangGraph or LangSmith.
10. A one-way stream of named text frames from server to browser over a normal HTTP response.
11. `meta`, then `token` (many), then `done` or `error`.
12. A blank line ends a frame; JSON encodes any line breaks in the answer safely.
13. nginx buffering the whole response and sending it at the end.
14. EventSource only does GET and can't set headers; our chat is a POST with an `X-Bot-Key` header.
15. 6 (three question–answer pairs).
16. 8 words or fewer.
17. 4,000 characters.
18. Time to first token: from the question to the first word on screen.
19. Size 400, overlap 80; step = 320.
20. So every vector has length 1 and the dot product equals cosine similarity.

---

# PART 7 — Code drill solutions

## Drill 1 (Topic 1) — Basic RAG from memory (10–12 minutes)

**Task:** Write the whole basic RAG: chunk with overlap, embed and store, retrieve 40 → rerank → 6, grounded prompt. Then explain it aloud.

**Solution:** the code in section 2.2. Small differences in names are fine; the steps and the mapping back must be right.

**Checklist (score /5):**

| Points | What must be there |
|---|---|
| 1 | Two models loaded once at the top: a bi-encoder (bge-small) and a cross-encoder (bge-reranker) |
| 1 | `chunk` with `step = size - overlap` and windows of `size` words |
| 1 | Chunks embedded once with `normalize_embeddings=True`; question embedded the same way; scores with a dot product |
| 1 | Sort **descending**, keep 40; rerank (question, chunk) pairs; sort again, keep 6; **map back with `wide[i]`** |
| 1 | A grounded prompt (only from context, cite, exact refusal sentence) and the LLM **passed in** |

Take off up to one point if the spoken explanation is missing or unclear, even when the code is right.

**Common mistakes:** sorting ascending (forgetting the minus); `chunks[i]` instead of `chunks[wide[i]]`; loading models inside `retrieve`; forgetting to normalize; reranking all chunks instead of the 40; no refusal rule in the prompt.

**Ask after the drill:** "What would you change first for production?" (expected: tokens instead of words, a vector database with a tenant filter, citations with file and page).

## Drill 2 (Topic 2) — A Protocol and a factory with a dict (4 minutes)

**Task:** Write a `Protocol` with one method, two classes that satisfy it **without inheriting**, and a factory function that picks one by name from a dict, builds it once, and gives a clear error for an unknown name.

**Solution (it was run while writing this file, and it works):**

```python
from functools import cache
from typing import Protocol

class LLM(Protocol):
    name: str
    def generate(self, prompt: str) -> str: ...

class Gemini:                       # no inheritance: it just has the right shape
    name = "gemini"
    def generate(self, prompt: str) -> str:
        return "answer from gemini"

class Groq:
    name = "groq"
    def generate(self, prompt: str) -> str:
        return "answer from groq"

_BUILDERS = {"gemini": Gemini, "groq": Groq}

@cache                              # build each provider once
def get_llm(name: str) -> LLM:
    if name not in _BUILDERS:
        raise ValueError(f"unknown LLM {name!r}; valid: {sorted(_BUILDERS)}")
    return _BUILDERS[name]()

llm = get_llm("groq")               # in real code: get_llm(settings.llm_provider)
```

**Explain aloud:** "The Protocol says any LLM has a name and a generate method. Gemini and Groq match that shape without inheriting from it; that's structural typing. The factory keeps a dictionary from names to classes, so adding a vendor is one line. `@cache` means each provider is built once. An unknown name raises an error that lists the valid names. In the real project the name comes from `.env`, the method is an async stream, and the vendor import is inside each builder."

**Scoring:** 5 = Protocol + two non-inheriting classes + dict + cached getter + clear error, explained. 4 = missing the cache or the error. 3 = uses if/elif or inheritance, but works.

## Drill 3 (Topic 3) — An async generator that streams tokens, then a final event (4 minutes)

**Task:** Write a fake LLM that yields words, an `sse(event, data)` function that builds one frame, and an async generator that yields one `token` frame per word and then one `done` frame. Bonus: the FastAPI endpoint that returns it.

**Solution (it was run while writing this file, and it works; a missing `question` gives 422):**

```python
import asyncio, json
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

async def fake_llm(prompt: str):
    for piece in ["Returns ", "within ", "30 ", "days."]:
        await asyncio.sleep(0.05)   # pretend we are waiting on the network
        yield piece

def sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"

async def chat_stream(question: str):
    parts = []
    async for token in fake_llm(question):
        parts.append(token)
        yield sse("token", {"text": token})
    yield sse("done", {"answer": "".join(parts)})

app = FastAPI()

class ChatRequest(BaseModel):
    question: str

@app.post("/chat")
async def chat(req: ChatRequest):
    return StreamingResponse(chat_stream(req.question), media_type="text/event-stream")
```

**Explain aloud:** "`fake_llm` is an async generator: it yields pieces of text and awaits between them, like a real model streaming over the network. `sse` builds one frame: the event name, the data as JSON, and a blank line that ends the frame. `chat_stream` loops over the model, yields a token frame for each piece, keeps the pieces, and at the end yields a done frame with the full answer. The endpoint validates the body with Pydantic and returns a StreamingResponse with the event-stream content type, so each frame is sent as soon as it's yielded. In my project there's also a meta frame first, an error frame on failure, and the done frame carries citations and timings."

**Scoring:** 5 = async generator with `yield` + correct frame format with the blank line + JSON payload + final done event + explained. Take off a point for: no blank line, raw text instead of JSON, or using `return` instead of `yield`.

---

# PART 8 — Numbers and honest limits (Day 3)

## 8.1 Numbers to know

| Number | Meaning | Where in code |
|---|---|---|
| 400 / 80 / 320 | Whiteboard chunk size / overlap / step, **in words** (the project uses tokens) | section 2.2 |
| (N, 384) | Shape of the whiteboard index | section 2.2 |
| **40 → 6** (CV) | Candidates → chunks after reranking | `core/retrieval.py` |
| 3 | AI provider contracts: LLM, embedding, rerank (+ billing since Phase 6) | `providers/base.py` |
| 5 | LLM names the config accepts: gemini, groq, ollama, anthropic, openai | `config.py` |
| 3 | LLMs that really work: Gemini, Groq, Ollama | `providers/llm/` |
| 4 | Stubs: Anthropic LLM, OpenAI LLM, OpenAI embedder, Cohere reranker | `providers/` |
| `gemini-2.0-flash` | Default LLM model | `providers/llm/gemini.py` |
| `llama-3.3-70b-versatile` | Groq fallback model | `providers/llm/groq_llm.py` |
| `llama3.2` | Ollama local model | `providers/llm/ollama.py` |
| 0.2 | Temperature for all three working LLMs | the three LLM files |
| 300 s | Ollama timeout (a cold local model loads slowly) | `providers/llm/ollama.py` |
| ~130 MB / ~1.1 GB | Rough memory of the local embedder / reranker weights (why providers are cached) | `LEARNING.md` (Factory Pattern) |
| 429 | The status code free tiers actually hit; becomes a retryable rate-limit error | LLM provider files |
| 6 | Earlier messages sent to the LLM (3 pairs) | `config.py` (`chat_history_messages`) |
| 8 | Max words for a question to count as a follow-up | `core/chat.py` |
| 4,000 | Max characters in a question | `core/chat.py`, `api/schemas.py` |
| 800 / 3,000 | Answer / context limits, in tokens (Day 2) | `core/generation.py` |
| 20 / 10 | Rate limit per minute / burst, per widget key (Day 5 in depth) | `config.py` |
| 4 | SSE event types: meta, token, done, error | `api/chat.py` |
| 2 | Chat routes: widget (bot key) and playground (Clerk JWT) | `api/chat.py` |
| 422 / 429 | Invalid body / rate limit or plan cap | FastAPI / `api/chat.py` |
| 80 | Max characters of `client_message_id` | `api/schemas.py` |
| 36 | Test functions in `test_chat.py` (streaming, persistence, auth, limits, idempotency, failures) | `backend/tests/test_chat.py` |

## 8.2 Honest limits (say them before the interviewer finds them)

- **No LangChain, LangGraph or LangSmith in this project.** Your skills section lists them for other work; be ready to say where.
- **Only three LLMs really work** (Gemini, Groq, Ollama). Anthropic, OpenAI and Cohere are **stubs**.
- **No dedicated unit test for `FallbackLLM`** in `backend/tests/` (checked by searching the tests). The chat tests cover provider failure → error frame → refund, but not the Gemini → Groq switch itself. A good next test: a fake primary that raises a retryable error before the first token, and one that raises after it.
- **Fallback is simple:** no same-provider retry, no circuit breaker, no health tracking.
- **Bots with their own chosen model get no fallback** (on purpose).
- **A failure mid-answer leaves a partial answer** (on purpose: no splicing).
- **Follow-up handling is an 8-word rule**, not an LLM rewrite.
- **Token counts for the LLM are estimates** (about 4 characters per token); nothing is billed on them.
- **No recorded TTFT or latency benchmark yet.** They are logged on every turn; quote numbers only after collecting them.
- **The widget doesn't retry automatically**, and it uses `fetch`, so there is no EventSource auto-reconnect. Idempotent replay works for any client that retries with the same `client_message_id`.
- **The whiteboard RAG is a study version**, not the project's code. Its weaknesses are listed in section 2.6.

---

# PART 9 — Glossary (new terms used today)

Terms already defined on Days 1 and 2 (RAG, embedding, cosine similarity, HNSW, chunk, token, bi-encoder, cross-encoder, reranker, idempotent, refusal, event loop, Celery, Redis) are only repeated here when today adds something.

| Term | Plain-English meaning |
|---|---|
| **ABC (Abstract Base Class)** | A Python class you must **inherit** from to count as that type. Nominal typing. |
| **`argsort`** | numpy function that returns the **positions** that would sort an array (smallest first). `argsort(-x)` gives largest first. |
| **`argpartition`** | numpy function that finds the top *k* positions without fully sorting; faster than `argsort` for "top 40 of a million". |
| **Async generator** | An `async def` function containing `yield`: it produces values one at a time and can wait on the network between them. Its body runs only when someone loops over it. |
| **Brute-force search** | Comparing the question with **every** vector. Exact, but slow for very large collections. |
| **Builder function** | A small function in the factory that constructs one provider (and imports its SDK). |
| **Cache (`functools.cache`)** | Remembers a function's return value for each argument, so the work is done once. It does not remember errors. |
| **Chained exception (`raise … from …`)** | Raising a new error while keeping the earlier one attached, so the report shows both. |
| **Circuit breaker** | A switch that stops calling a failing service for a while, then tries again. Not built here. |
| **Composition** | Building an object out of other objects (FallbackLLM *holds* two providers) instead of inheriting from them. |
| **Contract / interface** | A promised set of methods, separate from any implementation. |
| **CORS** | Browser rules for which websites may call an API. Ours allows all origins because credentials are headers, not cookies. |
| **`Depends` (FastAPI)** | A function FastAPI runs before an endpoint, passing its result in. Used here for authentication. |
| **Dependency injection** | Passing a component in (like `llm=...`) instead of creating it inside, so it can be swapped or faked. |
| **`EventSource`** | The browser's built-in SSE reader. GET only, no custom headers. |
| **Factory** | A function that decides which concrete class to build and returns something matching the contract. |
| **Fake (in tests)** | A simple stand-in object with the right shape, e.g. an LLM that returns fixed text. |
| **Fallback / failover** | Switching to a backup provider when the main one fails. Here: Gemini → Groq. |
| **`fetch` + `ReadableStream`** | The browser way to read a response body piece by piece; the widget uses it to read SSE from a POST. |
| **Frame (SSE)** | One message in the stream: `event:` line, `data:` line, blank line. |
| **Hard Rule #2** | Project rule: no vendor SDK imported outside `app/providers/`. |
| **Lazy import** | Importing a library inside the function that needs it, so its cost is paid only when used. |
| **LangChain** | A Python framework of ready-made LLM-app building blocks (loaders, splitters, retrievers, model wrappers, chains). Not used here. |
| **LangGraph** | A framework for stateful, multi-step agent workflows drawn as graphs. Not used here. |
| **LangSmith** | A hosted tool for tracing and evaluating LLM apps. Not used here. |
| **`Literal` (type)** | A type that allows only listed values, e.g. `"gemini" \| "groq"`. With pydantic-settings, a wrong `.env` value fails at start-up. |
| **Long polling** | The browser asks; the server holds the request open until it has news. |
| **NDJSON** | "Newline-delimited JSON": one JSON object per line. Ollama streams this way. |
| **Nominal vs structural typing** | Nominal: "you are a Duck if you inherit from Duck". Structural: "you are a Duck if you have the Duck methods". |
| **numpy** | Python library for fast maths on arrays of numbers. |
| **Persona / model override** | Per-bot settings written by the owner: tone (Day 2) and, optionally, which LLM to use. |
| **Protocol (`typing.Protocol`)** | Python's structural interface: a class matches by having the right methods; checked by type checkers, not at runtime. |
| **Provider** | One vendor's implementation of a contract, e.g. `GeminiLLM`. |
| **Pydantic** | A library of typed classes that validate and convert data; FastAPI uses it for request bodies. |
| **Registry** | The factory's dict from provider names to builder functions. |
| **`retryable`** | A flag on each error type: true if trying again (or on another provider) could succeed. |
| **`run_in_threadpool`** | Runs a blocking function on a worker thread so the event loop keeps serving others. |
| **`runtime_checkable`** | Decorator that allows `isinstance` with a Protocol; checks method names only. |
| **sentence-transformers** | A library that loads embedding models (`SentenceTransformer`) and cross-encoders (`CrossEncoder`) in one line. |
| **SSE (Server-Sent Events)** | A standard one-way stream of named text frames from server to browser over normal HTTP. |
| **`StreamingResponse`** | FastAPI response that sends its body piece by piece from a generator. |
| **Stub** | A placeholder implementation that plugs in but raises "not implemented". |
| **Temperature** | How random the model's word choices are; 0.2 here. Low temperature does not prevent hallucination. |
| **TTFT (time to first token)** | Time from the question to the first word of the answer on screen. The number users *feel*. |
| **Upgrade handshake** | The extra step that turns an HTTP connection into a WebSocket; some proxies break it. |
| **WebSocket** | A permanent two-way connection between browser and server. |
| **`X-Accel-Buffering: no`** | Response header telling nginx not to buffer, so the stream reaches the browser as it's written. |
