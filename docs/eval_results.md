# RAG evaluation — Halden policy corpus, golden set v2

**Date:** 2026-12-11 · **Harness:** `backend/evals/run_eval.py` ·
**Questions:** `backend/evals/golden_set.json` v2: 46 total (37 answerable,
9 unanswerable) · **Corpus:** 4 fictional-company policy documents, 30 chunks.

## Headline

> With the reranker, the bot answered **37/37** answerable questions correctly,
> refused **9/9** unanswerable ones, and every citation pointed at a passage it
> was actually shown, including the exact PDF page (**5/5**).
> **Without the reranker**, two answers went wrong, including a **confidently
> wrong, cited answer** to a question whose look-alike lives in another
> document. The reranker earns its place on accuracy.
> **But it costs ~12.6 s of CPU time per question**, which is not shippable
> for live chat as configured. See *Findings*.

## Setup

| | |
|---|---|
| LLM | Gemini (`GEMINI_MODEL=gemini-2.5-flash`) |
| Embedder | `bge_local` (bge-small, 384-dim, CPU) |
| Reranker | `bge_local` cross-encoder vs `noop` (ablation) |
| Retrieval | up to 40 candidates → rerank → top 6 (production defaults); the corpus has 30 chunks, so all 30 are candidates |
| Vector store | Qdrant local `:memory:` mode (same `VectorStore` code and tenant filters; exact search) |
| Grading | deterministic: phrase matching, evidence-phrase ranks, citation parsing. Rules in `golden_set.json` → `scoring` |

### Corpus

| Document | Format | Chunks | Purpose |
|---|---|---:|---|
| `halden_policy_handbook.md` | Markdown | 6 | customer + employee policies (v1 corpus) |
| `halden_store_operations_manual.md` | Markdown | 6 | same topics, different facts (in-store returns, 14/30-day rules, dogs in stores) |
| `halden_wholesale_partner_terms.pdf` | PDF, 8 pages | 8 | B2B contract; real page numbers for citation checks |
| `halden_it_acceptable_use_standard.md` | Markdown | 10 | stricter, more specific security rules (admin vs work accounts) |

Top-6 = **20%** of the corpus, so retrieval decides what the LLM sees.
Every evidence phrase is unique across the corpus and was validated
before the run.

## Results

| Metric | What it measures | Reranker on | Reranker off |
|---|---|---:|---:|
| **Hit@1** | correct passage ranked first | **86.5%** (32/37) | 64.9% (24/37) |
| Hit@3 | correct passage in top 3 | **94.6%** | 89.2% |
| **Hit@6** | correct passage among what the LLM sees | **100%** | 94.6% (35/37) |
| **MRR@6** | average 1/rank of the correct passage | **0.919** | 0.770 |
| **Answer accuracy** | answerable Qs with every required fact | **100%** (37/37) | 94.6% (35/37) |
| Citation rate | answers citing the *expected* document | **100%** | 94.6% |
| **Citation validity** | answers whose every citation matches a chunk shown to the model | **100%** | 100% |
| Page accuracy | PDF questions citing the correct page | **100%** (5/5) | 100% (5/5) |
| False refusal rate | answerable Qs wrongly refused | 0% | 0% |
| **Refusal recall** | unanswerable Qs correctly refused | **100%** (9/9)† | 100% (9/9) |
| Refusal precision | refusals that were justified | 100% | 100% |
| **Overall accuracy** | all 46 questions | **100%** (46/46)† | 95.7% (44/46) |
| Retrieval latency p50 / p95 | embed + search + rerank | 12,632 / 16,725 ms | 27 / 44 ms |
| First-token latency p50 / p95 | question → first streamed word | 15,795 / 20,674 ms | 1,581 / 5,043 ms |
| Total latency p50 / p95 | question → full answer | 15,949 / 22,823 ms | 1,855 / 5,123 ms |

† u03 errored in the main reranker-on run (Gemini "server disconnected", a
transient error the harness didn't retry at the time). It was re-run alone with
the same configuration and passed (`20261211T085824Z_v2_rerank_on_u03_retry.json`).
The main run's summary shows 45/45 scored and the combined total is 46/46.
Latency figures are from the 45 questions in the main run.

### By category

| Category | n | Reranker on | Reranker off |
|---|---:|---:|---:|
| factual | 10 | 100% | 100% |
| distractor (look-alike facts, same doc) | 6 | 100% | 100% |
| conditional (apply a rule) | 7 | 100% | 100% |
| multi_fact | 5 | 100% | 100% |
| **paraphrase** (wording differs from doc) | 4 | **100%** | **75%** |
| **cross_doc** (look-alike in another doc) | 5 | **100%** | **80%** |
| unanswerable | 9 | 100% | 100% |

### Reranker ablation: where it mattered

The reranker changed the evidence rank on 12 of 37 questions. It improved
10 of them and made 2 worse (q01 1→2, q23 3→4), none of which changed an answer.
The two that did change an answer:

| Q | Question | Without reranker | With reranker |
|---|---|---|---|
| **s01** | "I bought a jacket **in a Halden store**. From what date is the 30-day window counted?" | in-store passage **not retrieved**. Answered *"counted from the **delivery** date [handbook]"*: the online rule, **cited, confident, wrong** | rank 1 → "from the date of purchase" ✓ |
| **q22** | "I lost my work laptop on the train. What do I need to do?" | handbook passage not retrieved. Answered from the IT standard (remote wipe within 4 hours) and **missed the 24-hour reporting deadline** | rank 4 → both rules ✓ |

Largest rank gains: q11 (4→1, "45 days" data requests vs net-45 invoices),
q03 (4→1, 14-char work vs 20-char admin), q13 (3→1), and i04 (3→1 for both
evidence passages).

## Findings

1. **Without a reranker, look-alike passages produce confident wrong answers.**
   s01 is the textbook RAG failure: the retrieved chunk *looked* right (same
   "30-day return window"), the model faithfully used it, and the citation
   is real. Grounding checks can't catch that; only better ranking can.
   Both failures were in exactly the categories the reranker targets
   (cross_doc, paraphrase).
2. **The reranker is too slow on CPU as configured: ~12.6 s p50 retrieval.**
   v1 measured ~2.5 s with 6 candidates. With 30 candidates it's ~5×,
   consistent with cross-encoder cost growing linearly with the candidate
   count. A full 40-candidate retrieval would be slower still. This is a
   production blocker for live chat. Options, cheapest first: cut candidates
   to ~15–20, truncate passages fed to the cross-encoder, run the cross-encoder
   quantized/ONNX or on GPU, or switch `RERANK_PROVIDER=cohere` (already
   supported by the factory). Each option needs re-running this eval to confirm
   accuracy holds.
3. **Grounding and refusal are solid.** 9/9 unanswerable refused, with exact
   refusals even with near-misses in context (staff discount for "student
   discount", Denver store for "Denver Wi-Fi password", Boise for "Boise
   returns-center hours"). Zero false refusals. Specific-vs-general rules were
   kept apart: q03 → 14 characters (work accounts), i01 → 20 (administrators).
4. **Citations were valid in this run, but v1 showed they can be invented.**
   v1 found `p.1` on a Markdown file in 2/23 answers. v2 adds a
   *citation-validity* check (every citation must match a chunk the model was
   shown, page included) and found **0 invalid citations** in 82 answers across
   both runs. The behaviour is intermittent, so keep the check in every run
   rather than calling it fixed. It's a measurement, not a fix.
5. **Page citations on PDFs are exact.** w01–w05 each cited the expected page
   (5/5), because PDF chunks carry `page_start`/`page_end` into the excerpt
   header.

## Limitations

- **Sample size.** 37 answerable questions → one question ≈ 2.7 points. The
  reranker's +21.6-point Hit@1 gain (8 questions) is a clear signal. A
  1–2 question difference would not be.
- **Synthetic, clean documents.** Real policies have tables, scans, headers
  and multi-column PDFs. This tests retrieval and grounding, not messy
  extraction.
- **30 chunks is still small.** Production bots have hundreds to thousands of
  chunks, where retrieval is harder and reranking even more valuable. It's
  also slower, which is why finding 2 matters.
- **Phrase-match grading** can mark a correct, unusually worded answer wrong. Every
  failure in this report was read by hand: s01 was genuinely wrong, and q22 was
  incomplete rather than invented.
- **Local exact search.** Qdrant Cloud was unreachable during the run (TLS
  reset, which looks like a suspended free-tier cluster). With 30 points, exact
  search and HNSW return the same results.
- **One LLM, one run per configuration.** Generation is not deterministic.
  Repeated runs would give a variance estimate.

## Reproduce

```bash
cd backend
python -m evals.run_eval --local-qdrant --label v2_rerank_on
python -m evals.run_eval --local-qdrant --reranker noop --label v2_rerank_off
# drop --local-qdrant to run against QDRANT_URL (tenant eval_org/eval_policies; add --cleanup)
```

Per-question answers, retrieved chunks, evidence ranks and citations:
`backend/evals/results/20261211T084917Z_v2_rerank_on.json`,
`backend/evals/results/20261211T085624Z_v2_rerank_off.json`,
`backend/evals/results/20261211T085824Z_v2_rerank_on_u03_retry.json`.

---

## History: v1 (handbook only, 29 questions)

The first run used only `halden_policy_handbook.md`: **6 chunks with top-6, so
the LLM saw the whole document every time** (a saturated benchmark). Both
configurations scored 100% answer accuracy. The reranker differed only in
ranking (Hit@1 95.7% vs 91.3%, MRR 0.978 vs 0.957) at +2.5 s retrieval latency.
The run's value was diagnostic: it exposed the saturation, which led to the
v2 corpus, and the invented `p.1` citations, which led to the citation-validity
metric. Reports: `backend/evals/results/20261211T075324Z_rerank_on.json`,
`backend/evals/results/20261211T075741Z_rerank_off.json`.
