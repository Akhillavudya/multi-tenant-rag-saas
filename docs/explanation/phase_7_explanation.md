# Phase 7 — Evaluation: measuring how accurate the chatbot is

PLAN §7 asks for "a metrics section (answer latency p50/p95, retrieval hit-rate
on a 20-question eval set)" in the README. This section builds that evaluation
harness: a fixed policy corpus, a golden question set with known answers, and
a script that scores the full pipeline (retrieve → rerank → generate) and
prints the numbers.

The core idea in one line: **you can only improve what you can re-measure. An
evaluation set turns "the bot seems fine" into a number you can compare from
one commit to the next.**

| Step | File | What it provides |
|---|---|---|
| 1 | `backend/evals/corpus/halden_policy_handbook.md` | the documents being tested on |
| 2 | golden question set | questions, expected facts, expected evidence |
| 3 | eval script | ingest → ask → score → report |
| 4 | results write-up | the measured numbers, reranker on vs off |

---

## File 1 — `backend/evals/corpus/halden_policy_handbook.md`

### Purpose

The evaluation corpus is a policy handbook for a fictional company, with
customer policies (returns, shipping, warranty, privacy) and employee policies
(leave, remote work, expenses, conduct, security). Every fact is invented, so a
correct answer can only come from retrieval and never from what the LLM learned
in training.

### Analogy

An examiner writes the textbook chapter *and* the exam. Because no student
has seen the chapter before, a right answer means they read it. They can't
have known it already.

### Main pieces

- **Two parts, sixteen sections.** At about 400 tokens per chunk
  (`DEFAULT_MAX_TOKENS` in `core/chunking.py`), this splits into roughly 8–12
  chunks. That's enough for retrieval to have real choices to make and to make
  real mistakes, while staying small enough to read in full.
- **Precise, checkable facts.** Numbers, durations and named exceptions ("$6.95
  deducted", "16 weeks", "Tuesday in-office") can be checked automatically by
  looking for the expected fact in the answer.
- **Distractors (deliberate near-collisions).**
  - "30 days" appears in returns (A1), marketing-data deletion (A4), expense
    claims (B5) and new-hire training (B7).
  - Warranty lengths are lifetime, 1 year and 2 years for different product
    types (A3).
  - "within N days" deadlines appear in shipping claims (14), privacy requests
    (45), the conflict-of-interest report (10 business days), and so on.
  These test whether retrieval picks the *right* passage and not just one
  that looks similar.
- **Exceptions and conditions.** Loyalty members get 60 days, fuel canisters
  can't be returned at all, Canada-only shipping, and so on. Questions about these need
  the model to apply a rule correctly, not just find a number.
- **Gaps left on purpose.** No price matching, no health insurance, no pet
  policy, no 401(k). These are the basis for *unanswerable* questions, where the
  correct behaviour is the exact refusal "I don't have that information."

### Flow

This file contains no code. The eval script (file 3) passes it to the normal
`ingest_file()` path under an isolated tenant, so it goes through the same
extraction → chunking → embedding → Qdrant upsert as a customer upload.

### Gotchas

- **Use real-world facts and the score is meaningless.** If the handbook said
  "returns within 30 days" for a real retailer, the LLM could answer from memory
  and the score would overstate retrieval quality. That's why every fact here is
  invented.
- **Markdown has no pages.** Citations for this file will be
  `[halden_policy_handbook.md]` with no page number (see `_page_count` in
  `core/ingestion.py`). So the citation check scores the source name only. To
  test page citations, add a PDF to the corpus later.
- **Changing the corpus invalidates old scores.** Treat it as versioned. If you
  edit a fact, update the golden set in the same commit.
- **One document can't test cross-document confusion.** It tests choosing
  between sections, which is where most real policy-bot errors happen anyway.
  A second document is an easy extension.

### Interview questions

**Q: Why build a synthetic corpus instead of testing on a real company's
policies?**
A: For contamination control. An LLM may have seen real public policies during
training, so a correct answer doesn't prove that retrieval worked. Invented
facts make the model depend on the retrieved context, so the score measures the
RAG system and not the model's memory. The tradeoff is realism: synthetic text
is cleaner than real PDFs. So you'd also keep a small set of real documents
for checking extraction.

**Q: What are distractors in a retrieval test set, and why include them?**
A: They're passages that look similar to the right answer but contain the
wrong fact, like "30 days" for returns vs "30 days" for expense claims. Without
them, almost any retriever scores well because the right chunk is the only one
that's even close. With them, the test shows whether ranking is precise, and
that's exactly what a reranker should improve.

---

## File 2 — `backend/evals/golden_set.json`

### Purpose

The answer key. It has 29 questions about the handbook, and each one records
what a correct answer must contain (`must_include`), which exact passage should
be retrieved (`evidence`), and whether the right behaviour is to refuse
(`answerable: false`). Without it the eval script has nothing to score
against.

### Analogy

A teacher's marking scheme. It doesn't hold one model essay; it lists the
points that must appear, each with acceptable wordings.

### Main pieces

- **`must_include`: a list of groups, AND across groups, OR within a group.**
  `[["$14.99", "14.99"], ["2 business days", "two business days"]]` means the
  answer must mention the price (either form) *and* the speed (either form).
  Matching ignores case and whitespace.
- **`evidence`: exact phrases copied from the corpus.** A retrieved chunk is
  "the right chunk" if its text contains the phrase. This is deliberately
  **chunk-ID-free**. If we stored "chunk #7 is correct", every change to
  chunk size or overlap would break the golden set. A phrase stays valid
  whatever the chunking.
- **Categories.** Each category exists to show up a different failure:

  | Category | Count | Failure it catches |
  |---|---|---|
  | factual | 6 | basic retrieval or generation is broken |
  | distractor | 6 | retrieval picks a similar-looking but wrong passage (several "30 days" rules) |
  | conditional | 6 | right passage, but the rule is applied wrongly (loyalty member, $60 order, kayak) |
  | multi_fact | 3 | answer covers only half the question |
  | paraphrase | 2 | question words differ from document words ("laptop" vs "device") |
  | unanswerable | 6 | hallucination: answering when the documents are silent |

- **u05 is a near-miss trap.** "Boise returns center" *is* in the
  handbook, but its opening hours aren't. A weak bot finds the Boise chunk and
  invents hours.

### Flow

This file is static data. File 3 loads it, asks each `question`, and compares
the retrieved chunks with `evidence` and the answer with `must_include`.

### Gotchas

- **Short wordings over-match.** I originally accepted `"IT"` for "IT Service
  Desk". Case-insensitively, that matches "it" in almost every sentence, so
  q22 would have passed for any answer. The validation step flags any accepted
  wording shorter than 4 characters for manual review. `$40` and `$60` were
  kept because the `$` makes them specific.
- **Evidence must appear exactly once in the corpus.** If a phrase appeared
  twice, a chunk could "contain the evidence" while coming from the wrong
  section. The validation step asserts that each phrase appears exactly once.
- **Keep evidence phrases short.** A long phrase may be split across two
  chunks at a chunk boundary, and then no single chunk contains it.
  The phrases here are 4–10 words.
- **Phrase matching under-counts unusual wordings.** "two weeks"
  written as "a fortnight" would score as wrong. When a run reports a failure,
  read the actual answer before blaming the bot.
- **Edit the corpus, then update this file in the same commit.** Otherwise the
  scores measure the mismatch and not the bot.

### Interview questions

**Q: Why label retrieval ground truth with evidence phrases instead of chunk
IDs?**
A: Chunk IDs depend on the chunking settings. Change the chunk size from 400 to
300 tokens and every ID shifts, so the golden set silently becomes wrong.
An evidence phrase belongs to the *document*, so the same labels keep working
across chunking experiments. That matters because chunking is one of the
things you most want to tune using the eval.

**Q: Why include unanswerable questions in a RAG eval?**
A: A bot that always answers something scores perfectly on answerable
questions and still hallucinates in production. Unanswerable questions
measure the other side, refusing when the documents are silent. Without
them you can't see the trade-off between "helpful" and "makes things up".

---

## File 3 — `backend/evals/run_eval.py`

### Purpose

Turns the golden set into numbers. It ingests the handbook under an isolated
tenant, asks every question through the real pipeline, scores retrieval and
answers, prints a report and saves every answer to JSON. Without it,
"accuracy" is just an impression from chatting with the bot. Concept depth:
LEARNING.md → *RAG evaluation: Hit@k, MRR, answer accuracy, refusal
precision/recall*.

### Analogy

It's the exam invigilator and the marker in one. It hands out the questions,
times each answer, marks against the scheme, and files every script so any
mark can be re-checked.

### Main pieces

| Piece | What it does | When it runs |
|---|---|---|
| `load_golden_set` | JSON → frozen `GoldenQuestion`s; resolves the corpus path | start |
| `normalize` | lowercases, straightens quotes and dashes, collapses whitespace | every comparison |
| `evidence_rank` | 1-based rank of the first chunk containing an evidence phrase | per answerable question |
| `contains_all_groups` | AND across groups, OR within a group | per answerable question |
| `is_strict_refusal` / `is_soft_refusal` | exact refusal vs "documents don't cover…" | per question |
| `ask` | `retrieve` + `stream_answer`, recording retrieval / first-token / total ms | per question |
| `evaluate_question` | retries rate limits (20s, 40s backoff), records other errors | per question |
| `summarize` | all metrics + per-category breakdown, errors excluded | end |
| `print_report` / `save_report` | console table + `evals/results/<utc>_<llm>_<reranker>.json` | end |

### Flow

1. Parse flags (`--reranker`, `--ids`, `--skip-ingest`, `--cleanup`, `--delay`).
2. Build the embedder, a `VectorStore` sized to its dimension, the reranker
   (flag or `.env`) and the LLM, all through the factory, never a vendor SDK
   (CLAUDE.md rule 2).
3. `ingest_file(corpus, org_id="eval_org", chatbot_id="eval_policies")`.
   Point IDs are deterministic, so re-running overwrites rather than duplicates.
4. For each question: retrieve top-6 from 40 candidates → stream the answer →
   score → print one PASS/FAIL line → sleep `--delay` seconds.
5. Summarize → print → save JSON → optionally delete the eval tenant's chunks.
6. Exit code 1 if any question errored, so a script or CI can notice.

### Definitions used in the scoring

- **Answerable question correct** = not an exact refusal AND every
  `must_include` group matched.
- **Unanswerable question correct** = exact or soft refusal. Soft refusals are
  accepted because prompt rule 3 allows "the documents don't cover X".
- **Citation rate** = answers containing `[halden_policy_handbook.md`, counted
  only over answers actually given. A refusal has nothing to cite.
- **Hit@k for multi-evidence questions** = *every* evidence phrase must be in
  the top k. That's strict: half the facts retrieved isn't a hit.
- **MRR** uses `evidence[0]`, the primary passage.

### Gotchas

- **Free-tier rate limits.** Gemini's free tier allows only a few requests per
  minute. Hence `--delay 6` by default and the backoff on
  `ProviderRateLimitError`. If questions still error, raise `--delay`.
- **Errors aren't failures.** A quota outage would otherwise read as "0%
  accuracy". Errored questions are excluded from metrics and listed separately.
- **The first question is slower.** bge-small and the reranker load their
  weights on first use, so q01's latency includes model loading. With 29
  samples, the p95 is roughly the second-slowest answer, so read it as rough.
- **It bypasses `core/chat.py`.** Follow-up rewriting, metering and plan limits
  aren't exercised. That's intended: this measures answer quality, not billing.
  Every question is a standalone first turn.
- **Keep comparisons fair.** Compare runs only with the same golden-set
  version, LLM and `TOP_K`. The JSON `run` block records all of these.

### Interview questions

**Q: Your eval shows Hit@6 = 100% but answer accuracy = 80%. Where's the
problem and how do you find it?**
A: Retrieval delivered the right passage every time, so the loss is in
generation. The model misread it, missed half of a multi-part answer, applied a
condition wrongly, or the grader missed a paraphrase. Open the saved JSON for
the failed IDs and read the answers next to their retrieved chunks. If the
answer is right but worded differently, fix the golden set. If it's genuinely
wrong, fix the prompt or the model.

**Q: Why run the same eval with `RERANK_PROVIDER=noop`?**
A: That's an ablation: remove one component and measure the drop. The
reranker adds latency on every query, so it has to justify that cost with
better ranking. The comparison shows up mainly in Hit@1 and MRR, because the
reranker's job is to move the right chunk *up*, and on the distractor
questions, where similar-looking passages compete.

---

## File 3 (edit) — `--local-qdrant` flag in `run_eval.py`

The Qdrant Cloud cluster refused TLS connections during the first run (WinError
10054, "connection forcibly closed"). DNS resolved and other HTTPS sites worked,
so the cluster itself was refusing. That's the usual sign of a suspended
free-tier cluster. `VectorStore` already supported `location=":memory:"` (built
for `test_isolation.py`), so the eval gained a flag to use it. It's the same
filter code path, with exact search instead of HNSW. `--skip-ingest` is rejected
alongside it, because an in-memory store starts empty every run, and scoring
against nothing would report a broken bot when the real problem is a misused flag.

---

## File 4 — `docs/eval_results.md`

### Purpose

The lab report: setup, side-by-side metrics for reranker on and off,
per-question ablation, findings and limitations. Without it the numbers exist
only in terminal scroll-back and JSON files, with no record of what they do
and don't prove.

### Analogy

A lab report. It records the method, the results table, the observations and
an honest limitations section, so someone else can reproduce the result or
challenge it.

### Main pieces

- **Headline with its caveat right next to it.** 100% accuracy, *and* the
  reason it's less impressive than it sounds.
- **Results table.** Each metric has a one-line "what it measures" column, so
  the report stands alone.
- **Ablation table.** Per-question rank changes, so "+4.4 points Hit@1" can be
  seen to be a single question.
- **Findings.** Solid refusal behaviour, invented page citations, reranker
  CPU cost.
- **Limitations and next steps.** Saturation, sample size, single format.

### Gotchas this run exposed

- **Saturated benchmark.** 6 chunks with top-6 means the LLM always sees the
  whole document. Hit@6 = 100% is automatic. Always compare the chunk count with
  top-k before trusting a retrieval metric. The rule of thumb: corpus ≥ 5× top-k
  chunks.
- **A metric can pass while the behaviour is wrong.** The citation rate was 100%,
  yet 2 answers invented "p.1". Reading the raw answers caught what the metric
  missed. Every eval needs a manual pass over a sample of the outputs.
- **Small-sample deltas.** With 23 questions, one question = 4.3 points. Never
  report a one-question difference as an improvement.
- **The latency of the component under test.** The reranker cost ~2.5 s per query
  on CPU for 6 candidates. A quality gain always has to be weighed against its
  latency.

### Interview questions

**Q: Your RAG eval reports 100% accuracy. What do you check before believing
it?**
A: First, whether the test can fail at all. Compare corpus chunks with top-k: if
the model always sees everything, retrieval isn't being tested. Second, the
sample size, to see what one question is worth in percentage points. Third,
read raw outputs, because metrics only check what they were written to check.
Here, reading the answers showed invented page citations that a 100% citation
rate had hidden. Fourth, test for contamination: are the facts invented, so
memory can't answer?

**Q: The reranker improved Hit@1 by 4 points but added 2.5 s. Do you ship it?**
A: Not on this evidence. Four points is one question out of 23, which is
noise, and answer accuracy didn't move because the LLM saw every chunk anyway.
I'd re-measure on a corpus large enough that ranking decides what the LLM sees,
then weigh the accuracy gain against the latency. If it's still worth having,
cut the cost with fewer candidates, a smaller cross-encoder or a GPU/hosted
reranker.

---

## File 5 — `backend/evals/corpus/halden_store_operations_manual.md`

### Purpose

The second corpus document: a retail store operations manual for in-store
staff. It deliberately covers the same *topics* as the handbook with different
*facts*, so retrieval has to choose between documents and not just between
sections. It's part of fixing the saturated benchmark from File 4 (6 chunks,
top-6, so retrieval could never fail).

### Analogy

Two binders on the same shelf, "Customer Handbook" and "Store Manual", both
with a Returns tab. The clerk has to open the right one.

### Main pieces: the hard negatives it introduces

| Store manual says | Collides with (handbook) | Question it threatens |
|---|---|---|
| 30-day window counted from **purchase** (in-store) | 30 days from **delivery** (online) | q01 |
| Price **adjustment** within 14 days (Halden's own price drop) | nothing on price **matching** | u01, which must still refuse |
| Leashed dogs welcome **in stores** | nothing about the **office** | u03, which must still refuse |
| Boise returns center mentioned (RTV shipments) | Boise center mentioned, no hours | u05, which must still refuse |
| 14-day max rental; 14-day price adjustment | 14 days to report a missing parcel | q10 |
| 10 business days repair turnaround / cheque | 10 business days conflict-of-interest report | q12 |
| 30% staff discount; lost-and-found 30 days | 30-day expense claims | q07 |
| incident logged within 24 hours | lost device reported within 24 hours | q22 |
| $25/day tent rental | receipts required above $25 | — |

### Verification run after writing

- Every existing evidence phrase still appears **exactly once** across the
  whole corpus, so no golden-set label became ambiguous.
- Trap-term scan for the six unanswerable questions: only the intended
  near-misses (Boise without hours, dogs in stores, "head office" for cheques).
  No price matching, insurance, 401(k), CEO or office-pet policy.
- Chunk count with the real chunker: 6 chunks / 2,089 tokens. Corpus total is
  now **12 chunks**, still below the ≥30 target, so the next two documents need
  to be roughly 3,000+ tokens each.

### Gotchas

- **Adding a document can silently change the "right" answer.** If this manual
  had said "Halden does not match competitor prices", u01 would become
  answerable while the golden set still expects a refusal. The trap-term scan
  exists to catch exactly that.
- **Hard negatives raise difficulty for refusal, too.** A bot that sees "dogs
  welcome in stores" may answer the office question with it. That's a
  grounding failure the eval should now be able to catch.

### Interview questions

**Q: What is a hard negative, and why does it matter for evaluating a reranker?**
A: A passage that's close to the query in topic and wording but doesn't
answer it, like "30 days from purchase" when the question is about online
orders. With only easy negatives, plain vector search already ranks the right
passage first, so a reranker shows no benefit. Hard negatives are where a
cross-encoder, which reads query and passage together, beats a bi-encoder
that compares two separately computed vectors. They're also used as training
examples to fine-tune retrievers.

**Q: You add a new document to a knowledge base and your eval accuracy drops.
Is the bot worse?**
A: Not necessarily. First check whether the new document changed the correct
answer to any golden question (made an unanswerable one answerable, or
introduced a conflicting fact). Then check whether its passages are now
outranking the right evidence. The first is a golden-set bug. The second is a
genuine retrieval weakness that the old corpus couldn't reveal.

---

## File 6 — `backend/evals/corpus/halden_wholesale_partner_terms.pdf`

### Purpose

The third corpus document and the only PDF: an 8-page wholesale partner
agreement. It adds chunks (corpus now 20), exercises the PDF extraction path
real customers use most, and gives the bot **pages that really exist**, so the
eval can tell a correct `p.4` citation from the invented `p.1` seen in File 4.

### Analogy

A contract with resellers. Its clauses use the same numbers as the staff rules
("45 days", "$2,500", "24 hours") with different meanings, like two forms that
both say "deadline: 30 days".

### How it was produced

1. Written as HTML with `break-before: page` before each Part, so content →
   page mapping is deterministic (Part N = page N).
2. Printed with headless Edge: `msedge --headless=new --no-pdf-header-footer
   --print-to-pdf=<out> file:///<src>.html`. No new Python dependency, and
   `--no-pdf-header-footer` stops the browser from stamping the date and file URL
   onto every page, where they would end up inside chunks.
3. Read back through `app.core.extraction.extract` (pypdf) → 8 page blocks →
   `chunk_blocks` → **8 chunks, one per page, pages (1,1)…(8,8)**.

Source HTML: kept in the session scratchpad only (`scratchpad/pdfsrc/`). To edit
the PDF later, keep that source in the repo or regenerate it from this text.

### Hard negatives it introduces

| PDF says | Collides with | Threatens |
|---|---|---|
| invoices **net 45** days | data access requests within **45 days** | q11 |
| minimum order **$2,500** | expenses above **$2,500** need director approval | — |
| defects reported within **5 business days** | refund in **5 to 7 business days** | q19 |
| recalls pulled within **24 hours** | lost device within **24 hours** | q22 |
| breach notice within **48 hours** | supervisory authority within **72 hours** | — |
| 90-day unsold-stock returns, 15% restocking | 30/60-day consumer returns | q01, q13 |
| "expedited delivery of wholesale orders is not offered" | kayaks excluded from expedited shipping | q17 |
| repairs **15 business days** | store repairs **10 business days** | — |
| partner **liability insurance** $2M | nothing on employee **health** insurance | u02, which must still refuse |
| consumer returns through partners not accepted at Halden | handbook return rules | q01 |

### Gotchas

- **Browser headers and footers become chunk text.** Without
  `--no-pdf-header-footer`, every page would start with a date and a `file:///`
  path, polluting embeddings and citations. The check asserts neither appears.
- **One page = one chunk here only because each page is short (~270 tokens).**
  On dense PDFs, chunks span page breaks and cite `pp.3-4`. That's correct
  behaviour, and the golden set must accept either page when evidence sits
  near a break.
- **Scanned PDFs would fail extraction.** This one is text-based (browser-
  printed), which is what pypdf supports. That's a known limit, not tested here.
- **Corpus total is 20 chunks.** Still under the ≥30 target, so the next
  document must add roughly 10.

### Interview questions

**Q: How do you make a RAG system cite page numbers accurately?**
A: Carry the page through the whole pipeline as metadata. Extract per page,
tag each chunk with `page_start`/`page_end` (a chunk can span a break), store
it in the vector payload, and render it into the excerpt header the LLM sees,
like `[terms.pdf p.4]`. Then instruct the model to copy citations only from
headers. Finally, *verify*: check every cited page against the pages of the
chunks actually retrieved. Prompting alone doesn't stop invention, as this
eval showed.

**Q: Why generate a PDF test fixture instead of downloading a real one?**
A: Control and contamination. A generated PDF has invented facts (so the LLM
can't answer from memory), a known page layout (so page labels are exact), and
no licensing questions. Real PDFs are still needed separately to test
messy extraction (columns, tables, scans), but that tests a different property.

---

## File 7 — `backend/evals/corpus/halden_it_acceptable_use_standard.md`

### Purpose

The fourth and final corpus document: the IT department's full security
rulebook. It brings the corpus to **30 chunks**, so the 6 chunks the LLM sees
are 20% of the knowledge base. Retrieval now decides what the model can
answer from, which makes Hit@6 a real measurement instead of an automatic 100%.

### Analogy

The handbook is the one-page "security basics" poster in the break room; this
is IT's full rulebook. Both talk about passwords and lost devices, and the
right answer depends on which account or situation the question is about.

### Main pieces: specificity conflicts and hard negatives

The standard says "where the two differ, the stricter rule applies". The two
documents don't contradict each other; they cover different scopes:

| IT standard says | Handbook says | Threatens |
|---|---|---|
| **admin/service** passphrases ≥ **20** characters | **work accounts** ≥ 14 characters | q03 |
| remote wipe within **4 hours**; police report in 3 business days | report lost device within **24 hours** to IT Service Desk | q22 |
| phishing and incidents reported within **1 hour** | — | q22 |
| BYOD security updates within **14 days**; patches 14 days | parcel claims within **14 days** | q10 |
| email kept **3 years**, logs **13 months**, backups **35 days** | order records **7 years** | — |
| notify IT **10 business days** before travel abroad | work abroad ≤ 20 working days, tax check 4 weeks | — |
| USB exception **30 days**; account lockout 15 min | expense claims **30 days** | q07 |
| software decision **5 business days** | refund **5 to 7 business days** | q19 |
| Chief Information Security Officer | no CEO named | u06, which must still refuse |

### How the size target was reached

The first draft gave 8 chunks (28 total). Adding ~600 tokens added only one
chunk, because the chunker packs text up to 400 tokens and the earlier chunks
had been under-full (they broke at section boundaries). A further ~350-token
section brought it to 10 chunks / 3,620 tokens, **30 total**. Chunk count isn't
proportional to text length, so always re-measure with the real chunker
instead of estimating.

### Gotchas

- **Don't shrink chunk size to hit a chunk-count target.** That would change
  the system under test. Add text instead; the pipeline stays as shipped.
- **"Stricter rule applies" is a trap for the LLM too.** Asked about "work
  accounts", a model that sees both documents might answer 20 (the stricter
  number). The golden set expects 14 for q03. If the eval flags this, read the
  answer: arguably it's a golden-set ambiguity rather than a bot error.
- **Chief Information Security Officer ≠ CEO.** It's a near-miss for u06,
  checked with the trap scan. "ceo" doesn't appear in the text (a substring
  check would have caught "ceo" inside other words, and nothing matched).

### Interview questions

**Q: Two policy documents give different numbers for the same rule. How should
a RAG bot handle it?**
A: First decide whether it's a real conflict or a scope difference: "work
accounts: 14" vs "admin accounts: 20" isn't a conflict. The prompt should make
the model answer for the scope asked and mention the other rule if relevant.
Real conflicts (two versions of one policy) should be surfaced with both
citations rather than resolved silently (our prompt's rule 7). Better still,
fix it at the source with document versioning metadata and filters, so a
superseded policy isn't retrieved at all.

**Q: Why does chunk count matter when you design a retrieval eval?**
A: If the corpus has about as many chunks as top-k, every query retrieves
everything and retrieval can't fail, so the eval only tests the LLM. A rule of
thumb is a corpus of at least 5× top-k, with distractors, so ranking decides
what the model sees. Production knowledge bases are far larger, so even this
underestimates real retrieval difficulty.

---

## File 8 — `backend/evals/golden_set.json` (v2)

### Purpose

The answer key for the 4-document, 30-chunk corpus. Version 2 adds
17 questions (now 46: 37 answerable, 9 unanswerable), a per-question expected
`source`, and expected `pages` for PDF questions. Without these, the new
documents would be ingested but never asked about, and citations to them
couldn't be checked.

### Analogy

The same marking scheme with a new column: not only "what must the answer
say" but "which book and page must it point to".

### Main pieces

- **`corpus` is now a list** of 4 files. **`default_source`** keeps the 29 v1
  questions unchanged (they all cite the handbook).
- **`source` per question.** Citation rate now checks the *right* document,
  not just any citation.
- **`pages` (PDF only).** w01–w05 each name the page their evidence is on, which
  feeds the new **page accuracy** metric.
- **New category `cross_doc`.** Questions whose answer has a look-alike in
  *another* document: s01 (in-store window from purchase vs online from
  delivery), s05 (30% staff discount vs 30-day rules), w01 (net 45 vs 45-day
  data requests), w02 ($2,500 order minimum vs $2,500 approval), i01 (20-char
  admin passphrases vs 14-char work accounts).
- **3 new unanswerable questions** with near-misses in the new documents:
  student discount (staff discount exists), Denver store Wi-Fi password
  (passwords and Denver both exist), gym memberships.

### Validation (run before any LLM call)

Every evidence phrase is unique across all 4 documents *and* located in the
question's declared source. Every `must_include` group has at least one
wording present in that source. The trap scan found no answer to u07–u09.

### Gotchas

- **v1 and v2 scores are not comparable.** Different corpus, different
  questions. Hold the golden-set version fixed when comparing two
  configurations. The report records it.
- **Evidence uniqueness must be checked on *extracted* text**, not on the
  source file. For the PDF, what matters is what pypdf returns.

### Interview question

**Q: How do you keep a golden set trustworthy as the knowledge base grows?**
A: Version it with the corpus and validate it automatically before every run:
evidence phrases unique and in the declared source, accepted wordings present,
unanswerable questions still unanswerable (trap scan). Any corpus edit that
breaks those checks fails loudly before you spend a single LLM call on a
broken answer key.

---

## File 3 (edit) — multi-document ingest and citation validity in `run_eval.py`

### What changed

- Ingests every file in `corpus`, not one.
- `GoldenQuestion` gained `source` and `pages`. `score_answer` now receives the
  retrieved chunks.
- **`parse_citations`** extracts every `[file.ext p.N]` / `[file.ext pp.N-M]` /
  `[file.ext]` from the answer. Brackets that don't name a file (like `[1]`) are
  ignored.
- **`citation_is_grounded`**: a citation is valid only if a chunk *the model
  was shown* has the same source, and the cited page lies inside that chunk's
  page range. A page on a Markdown file can never be valid, because Markdown
  chunks have no pages.
- New metrics: **citation validity** (answers whose every citation is
  grounded) and **page accuracy** (PDF questions citing an expected page). The
  report lists `INVALID CITATIONS` ids.
- More soft-refusal phrasings ("not specified", "doesn't mention", …), because
  the larger corpus makes partial "the documents don't say" answers likelier on
  unanswerable questions.

### Why check citations against *retrieved* chunks rather than the corpus?

A citation is a claim about *what the model read*. If it cites
`terms.pdf p.7` and page 7 wasn't among the 6 chunks it was given, it can't
have read it there, even if page 7 exists. Checking against the corpus would
let invented-but-plausible citations pass.

### Interview question

**Q: How would you detect hallucinated citations automatically?**
A: Parse every citation from the answer, then verify each one against the
retrieval context that was actually passed to the model: same document, and a
page within the cited chunk's page range. Anything else is invented. That's
cheap and deterministic. A stronger, costlier check also verifies that
the cited passage *supports* the sentence (an NLI model or LLM judge), which
catches real-but-irrelevant citations.

---

## File 3 (edit) — retry transient provider errors

u03 errored in the v2 reranker-on run with `ProviderUnavailableError: Server
disconnected without sending a response`. The harness retried only rate limits,
so one network blip became an excluded question. `TRANSIENT_ERRORS` now covers
rate limit, timeout and unavailable, retried with 20 s / 40 s backoff. Auth and
invalid-request errors are still recorded immediately, because retrying a bad key
just burns time. u03 was re-run alone and passed.

---

## File 9 — `docs/eval_results.md` (v2) and File 10 — README "Evaluation" section

### Purpose

The results write-up: what was measured, the side-by-side numbers, where the
reranker changed answers, and what the numbers don't prove. The README section
is the short version a recruiter or user reads. Without them, the eval's
conclusions live only in JSON files.

### Analogy

A lab report and its abstract. The report has the method, every table and the
limitations. The abstract is the paragraph people actually read, and it must
not claim more than the report supports.

### What v2 showed (and v1 couldn't)

| | v1 (6 chunks) | v2 (30 chunks) |
|---|---|---|
| Hit@6 reranker on / off | 100 / 100 (automatic) | 100 / **94.6** |
| Answer accuracy on / off | 100 / 100 | 100 / **94.6** |
| Hit@1 on / off | 95.7 / 91.3 | 86.5 / **64.9** |
| Retrieval p50 with reranker | 2.5 s (6 candidates) | **12.6 s** (30 candidates) |

- **The reranker's accuracy value only appeared once ranking mattered.** On
  v1 it changed nothing visible. On v2 it prevented a confidently wrong, cited
  answer (s01: in-store "from purchase" vs online "from delivery").
- **Its cost grew with the candidate count** (2.5 s → 12.6 s for 6 → 30 candidates),
  which is the expected linear cost of a cross-encoder: one forward pass per
  (query, passage) pair.

### Gotchas

- **Report the combined result honestly.** The main run had 1 errored question.
  The write-up states that u03 was re-run separately rather than silently
  merging it in, and that latency comes from the 45 questions in the main run.
- **Don't overclaim "fixed".** 0 invalid citations in v2 doesn't mean the
  invented-page behaviour is gone; v1 showed it's intermittent. The metric stays
  in every run.
- **A quality win can be a latency loss.** The README states both numbers side
  by side. Shipping the reranker as configured would make every chat answer
  take ~16 s.

### Interview questions

**Q: Your reranker raises answer accuracy from 94.6% to 100% but adds 12 s of
latency. What do you do?**
A: Keep the reranker and attack the cost, then re-measure. Cross-encoder cost is
linear in candidates, so first cut candidates from 40 to ~15–20 and check that
Hit@6 holds on the eval. Then truncate passages, use a quantized/ONNX model or a
GPU, or switch to a hosted reranker. Each change is accepted only if the eval
shows accuracy unchanged. Dropping the reranker would bring back exactly the
s01 failure: confident, cited and wrong.

**Q: What's the most dangerous failure mode you found, and why can't
grounding checks catch it?**
A: A wrong-but-grounded answer. Retrieval returned a look-alike passage
(online return rule), the model used it faithfully, and the citation was
real. Every faithfulness check passes, because the answer *is* supported by its
context; the context was just the wrong one. Only retrieval quality (ranking,
metadata filters, query understanding) prevents it, and only an eval with
expected *evidence* detects it.
