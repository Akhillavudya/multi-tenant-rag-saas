"""Evaluation harness: score the RAG pipeline against a golden question set.

    cd backend
    python -m evals.run_eval                       # reranker from .env
    python -m evals.run_eval --reranker noop       # ablation: no reranking
    python -m evals.run_eval --skip-ingest --ids q07,q08
    python -m evals.run_eval --cleanup             # delete the eval tenant's chunks after

Calls the SAME functions the chat API uses (ingest_file -> retrieve ->
stream_answer) under an isolated tenant, so the numbers describe what users
get rather than a parallel test path that can drift from production.

Scoring is deterministic phrase matching, defined in golden_set.json "scoring":
free, repeatable run to run, and every verdict can be checked by reading one
saved answer. An LLM judge would catch unusual phrasings but costs a call per
question and can grade the same answer differently on two runs.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import logging
import math
import re
import sys
import time
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from pathlib import Path

from app.config import settings
from app.core.generation import stream_answer
from app.core.ingestion import ingest_file
from app.core.retrieval import RetrievedChunk, retrieve
from app.core.vectorstore import VectorStore, VectorStoreError
from app.prompts import REFUSAL
from app.providers.base import (
    LLMProvider,
    ProviderError,
    ProviderRateLimitError,
    ProviderTimeoutError,
    ProviderUnavailableError,
    RerankProvider,
)
from app.providers.factory import (
    available_rerankers,
    get_embedder,
    get_llm,
    get_reranker,
)

logger = logging.getLogger("evals")

EVALS_DIR = Path(__file__).resolve().parent
DEFAULT_GOLDEN = EVALS_DIR / "golden_set.json"
RESULTS_DIR = EVALS_DIR / "results"

# An isolated tenant. Every search filters on org_id + chatbot_id (CLAUDE.md
# rule 3), so eval chunks can never surface in a real customer's bot.
EVAL_ORG_ID = "eval_org"
EVAL_CHATBOT_ID = "eval_policies"

TOP_K = 6  # what the LLM actually sees; same default as core/retrieval.py
CANDIDATES = 40
HIT_AT = (1, 3, TOP_K)

RATE_LIMIT_RETRIES = 3
RATE_LIMIT_BACKOFF_S = 20.0
TRANSIENT_ERRORS = (
    ProviderRateLimitError,
    ProviderTimeoutError,
    ProviderUnavailableError,
)

# The prompt demands the exact REFUSAL string, but its rule 3 also allows "the
# documents don't cover X". For an unanswerable question either is correct
# behaviour; for an answerable one, only the exact string counts as refusing,
# because a partial answer that notes a gap is still an answer.
SOFT_REFUSAL_PHRASES = (
    "don't have that information",
    "do not have that information",
    "don't cover",
    "do not cover",
    "doesn't cover",
    "does not cover",
    "not covered in",
    "doesn't specify",
    "does not specify",
    "not specified",
    "doesn't state",
    "does not state",
    "not stated",
    "doesn't mention",
    "does not mention",
    "don't mention",
    "do not mention",
    "not mentioned",
    "not provided",
    "no information",
)

# One bracketed citation as the prompt asks for it: "[terms.pdf p.3]",
# "[terms.pdf pp.3-4]" or "[notes.md]". Brackets that don't name a known file
# type (e.g. "[1]") are ignored rather than counted as invalid.
_CITATION = re.compile(
    r"^(?P<source>\S+\.(?:md|pdf|txt|docx))"
    r"(?:\s+pp?\.\s*(?P<first>\d+)(?:\s*-\s*(?P<last>\d+))?)?$"
)


# -- golden set ---------------------------------------------------------------


@dataclass(frozen=True)
class GoldenQuestion:
    id: str
    category: str
    question: str
    answerable: bool
    must_include: list[list[str]]
    evidence: list[str]
    source: str
    pages: list[int]  # acceptable cited pages; empty = no page check


@dataclass(frozen=True)
class GoldenSet:
    version: int
    corpus: list[Path]
    questions: list[GoldenQuestion]


def load_golden_set(path: Path) -> GoldenSet:
    raw = json.loads(path.read_text(encoding="utf-8"))
    default_source = raw["default_source"]
    questions = [
        GoldenQuestion(
            id=q["id"],
            category=q["category"],
            question=q["question"],
            answerable=q["answerable"],
            must_include=q["must_include"],
            evidence=q["evidence"],
            source=q.get("source", default_source),
            pages=q.get("pages", []),
        )
        for q in raw["questions"]
    ]
    return GoldenSet(
        version=raw["version"],
        corpus=[(path.parent / p).resolve() for p in raw["corpus"]],
        questions=questions,
    )


# -- matching (pure functions: the whole definition of "correct") -------------


def normalize(text: str) -> str:
    """Lowercase, straighten quotes and dashes, collapse whitespace.

    Without this, "don’t" (curly, what Gemini often emits) never matches
    "don't", and a refusal is scored as a hallucination.
    """
    text = text.replace("’", "'").replace("‘", "'").replace("–", "-").replace("—", "-")
    return re.sub(r"\s+", " ", text).strip().lower()


def evidence_rank(chunks: list[RetrievedChunk], phrase: str) -> int | None:
    """1-based rank of the first chunk containing `phrase`, or None."""
    needle = normalize(phrase)
    for rank, chunk in enumerate(chunks, start=1):
        if needle in normalize(chunk.text):
            return rank
    return None


def contains_all_groups(answer: str, groups: list[list[str]]) -> bool:
    """AND across groups, OR within a group."""
    text = normalize(answer)
    return all(any(normalize(alt) in text for alt in group) for group in groups)


def is_strict_refusal(answer: str) -> bool:
    return normalize(REFUSAL).rstrip(".") in normalize(answer)


def is_soft_refusal(answer: str) -> bool:
    text = normalize(answer)
    return any(phrase in text for phrase in SOFT_REFUSAL_PHRASES)


@dataclass(frozen=True)
class Citation:
    source: str
    first: int | None
    last: int | None

    def __str__(self) -> str:
        if self.first is None:
            return self.source
        return f"{self.source} p.{self.first}" + (
            f"-{self.last}" if self.last != self.first else ""
        )


def parse_citations(answer: str) -> list[Citation]:
    """Every "[source p.N]" in the answer, in order of appearance."""
    found: list[Citation] = []
    for inner in re.findall(r"\[([^\[\]]+)\]", normalize(answer)):
        match = _CITATION.match(inner.strip())
        if match is None:
            continue
        first = int(match["first"]) if match["first"] else None
        last = int(match["last"]) if match["last"] else first
        found.append(Citation(match["source"], first, last))
    return found


def citation_is_grounded(citation: Citation, chunks: list[RetrievedChunk]) -> bool:
    """True if a chunk the model was actually shown supports this citation.

    Same source required. A page, if cited, must lie inside a shown chunk's
    page range, so "p.1" for a Markdown file (no pages) or a page that was never
    retrieved counts as invented. Citing a PDF without a page is allowed: it
    is vague, not false.
    """
    for chunk in chunks:
        hit = chunk.hit
        if normalize(hit.source) != citation.source:
            continue
        if citation.first is None:
            return True
        if hit.page_start is None:
            continue
        end = hit.page_end if hit.page_end is not None else hit.page_start
        if (
            hit.page_start <= citation.first
            and (citation.last or citation.first) <= end
        ):
            return True
    return False


# -- per-question result ------------------------------------------------------


@dataclass
class QuestionResult:
    id: str
    category: str
    question: str
    answerable: bool
    answer: str = ""
    retrieved: list[str] = field(default_factory=list)
    evidence_ranks: list[int | None] = field(default_factory=list)
    hits: dict[str, bool] = field(default_factory=dict)
    reciprocal_rank: float = 0.0
    declined: bool = False
    answer_correct: bool = False
    cited_source: bool = False
    citations: list[str] = field(default_factory=list)
    invalid_citations: list[str] = field(default_factory=list)
    page_correct: bool | None = None  # None = question has no page check
    retrieval_ms: float = 0.0
    first_token_ms: float | None = None
    total_ms: float = 0.0
    error: str | None = None

    @property
    def correct(self) -> bool:
        """The single verdict: right answer if answerable, refusal if not."""
        return self.answer_correct if self.answerable else self.declined


def score_retrieval(
    result: QuestionResult, q: GoldenQuestion, chunks: list[RetrievedChunk]
) -> None:
    result.retrieved = [f"{c.citation} | {c.text[:80]!r}" for c in chunks]
    if not q.answerable:
        return
    ranks = [evidence_rank(chunks, phrase) for phrase in q.evidence]
    result.evidence_ranks = ranks
    for k in HIT_AT:
        result.hits[f"hit@{k}"] = all(r is not None and r <= k for r in ranks)
    primary = ranks[0]
    result.reciprocal_rank = 1.0 / primary if primary is not None else 0.0


def score_answer(
    result: QuestionResult, q: GoldenQuestion, chunks: list[RetrievedChunk]
) -> None:
    answer = result.answer
    citations = parse_citations(answer)
    result.citations = [str(c) for c in citations]
    result.invalid_citations = [
        str(c) for c in citations if not citation_is_grounded(c, chunks)
    ]
    if not q.answerable:
        result.declined = is_strict_refusal(answer) or is_soft_refusal(answer)
        return

    result.declined = is_strict_refusal(answer)
    result.answer_correct = not result.declined and contains_all_groups(
        answer, q.must_include
    )
    source = normalize(q.source)
    result.cited_source = any(c.source == source for c in citations)
    if q.pages:
        result.page_correct = any(
            c.source == source
            and c.first is not None
            and any(c.first <= page <= (c.last or c.first) for page in q.pages)
            for c in citations
        )


# -- running ------------------------------------------------------------------


@dataclass(frozen=True)
class Pipeline:
    store: VectorStore
    reranker: RerankProvider
    llm: LLMProvider


async def ask(
    q: GoldenQuestion, pipeline: Pipeline, result: QuestionResult
) -> list[RetrievedChunk]:
    """Run retrieve + generate once, recording timings into `result`."""
    started = time.perf_counter()
    chunks = await retrieve(
        q.question,
        org_id=EVAL_ORG_ID,
        chatbot_id=EVAL_CHATBOT_ID,
        store=pipeline.store,
        reranker=pipeline.reranker,
        candidates=CANDIDATES,
        top_k=TOP_K,
    )
    result.retrieval_ms = _ms_since(started)

    fragments: list[str] = []
    async for fragment in stream_answer(q.question, chunks, llm=pipeline.llm):
        if result.first_token_ms is None:
            result.first_token_ms = _ms_since(started)
        fragments.append(fragment)
    result.total_ms = _ms_since(started)
    result.answer = "".join(fragments)
    return chunks


async def evaluate_question(q: GoldenQuestion, pipeline: Pipeline) -> QuestionResult:
    """Ask one question, retrying transient provider failures, and score it.

    Rate limits, timeouts and "server disconnected" are retried with backoff:
    they say nothing about answer quality. Other provider errors (bad key,
    invalid request) are recorded, not raised: one bad call should not throw
    away every answer already paid for. Errored questions are excluded from
    every metric and reported separately, so an outage shows up as
    "n errored", never as a fake 0% accuracy.
    """
    for attempt in range(1, RATE_LIMIT_RETRIES + 1):
        result = QuestionResult(
            id=q.id, category=q.category, question=q.question, answerable=q.answerable
        )
        try:
            chunks = await ask(q, pipeline, result)
        except TRANSIENT_ERRORS as exc:
            wait = RATE_LIMIT_BACKOFF_S * attempt
            logger.warning(
                "transient provider error; backing off",
                extra={"org_id": EVAL_ORG_ID, "question_id": q.id, "wait_s": wait},
            )
            result.error = f"{type(exc).__name__} (after {attempt} tries): {exc}"
            await asyncio.sleep(wait)
            continue
        except ProviderError as exc:
            result.error = f"{type(exc).__name__}: {exc}"
            return result
        score_retrieval(result, q, chunks)
        score_answer(result, q, chunks)
        return result
    return result


async def run(args: argparse.Namespace) -> int:
    if args.local_qdrant and args.skip_ingest:
        # An in-memory store starts empty every run; skipping ingestion would
        # score every question against nothing and report it as a bad bot.
        raise ValueError("--skip-ingest cannot be used with --local-qdrant")
    golden = load_golden_set(Path(args.golden))
    questions = _select(golden.questions, args.ids)
    embedder = get_embedder()
    pipeline = Pipeline(
        store=VectorStore(
            dimension=embedder.dimension,
            location=":memory:" if args.local_qdrant else None,
        ),
        reranker=get_reranker(args.reranker),
        llm=get_llm(),
    )
    try:
        if not args.skip_ingest:
            for document in golden.corpus:
                ingested = await ingest_file(
                    document,
                    org_id=EVAL_ORG_ID,
                    chatbot_id=EVAL_CHATBOT_ID,
                    store=pipeline.store,
                    embedder=embedder,
                )
                print(f"ingested: {ingested.summary()}")

        results: list[QuestionResult] = []
        for index, q in enumerate(questions, start=1):
            result = await evaluate_question(q, pipeline)
            results.append(result)
            _print_progress(index, len(questions), result)
            if index < len(questions):
                await asyncio.sleep(args.delay)  # stay under free-tier RPM

        summary = summarize(results)
        print_report(summary, pipeline)
        path = save_report(
            golden,
            pipeline,
            summary,
            results,
            label=args.label,
            vector_store="local :memory:" if args.local_qdrant else "QDRANT_URL",
        )
        print(f"\nfull per-question report: {path}")

        if args.cleanup:
            await pipeline.store.delete_chatbot(
                org_id=EVAL_ORG_ID, chatbot_id=EVAL_CHATBOT_ID
            )
            print(f"deleted eval tenant chunks ({EVAL_ORG_ID}/{EVAL_CHATBOT_ID})")
        return 0 if summary["errors"] == 0 else 1
    finally:
        await pipeline.store.close()


def _select(questions: list[GoldenQuestion], ids: str | None) -> list[GoldenQuestion]:
    if not ids:
        return questions
    wanted = {i.strip() for i in ids.split(",")}
    unknown = wanted - {q.id for q in questions}
    if unknown:
        raise ValueError(f"unknown question ids: {sorted(unknown)}")
    return [q for q in questions if q.id in wanted]


def _ms_since(started: float) -> float:
    return round((time.perf_counter() - started) * 1000, 1)


# -- metrics ------------------------------------------------------------------


def percentile(values: list[float], p: float) -> float | None:
    """Nearest-rank percentile: the smallest value with >= p% of data at or below it.

    Chosen over interpolation because it always returns a latency that really
    happened, which is easier to reason about on a run of a few dozen samples.
    """
    if not values:
        return None
    ordered = sorted(values)
    rank = max(1, math.ceil(p / 100 * len(ordered)))
    return ordered[rank - 1]


def _rate(numerator: int, denominator: int) -> float | None:
    return round(numerator / denominator, 3) if denominator else None


def summarize(results: list[QuestionResult]) -> dict:
    scored = [r for r in results if r.error is None]
    answerable = [r for r in scored if r.answerable]
    unanswerable = [r for r in scored if not r.answerable]
    answered = [r for r in answerable if not r.declined]
    declined = [r for r in scored if r.declined]

    retrieval = {
        name: _rate(sum(r.hits.get(name, False) for r in answerable), len(answerable))
        for name in (f"hit@{k}" for k in HIT_AT)
    }
    retrieval["mrr"] = (
        round(sum(r.reciprocal_rank for r in answerable) / len(answerable), 3)
        if answerable
        else None
    )

    generation = {
        "answer_accuracy": _rate(
            sum(r.answer_correct for r in answerable), len(answerable)
        ),
        "citation_rate": _rate(sum(r.cited_source for r in answered), len(answered)),
        # Answers (of any question) whose every citation points at a chunk the
        # model was actually shown. Catches invented pages and invented sources.
        "citation_validity": _rate(
            sum(not r.invalid_citations for r in scored if r.citations),
            sum(1 for r in scored if r.citations),
        ),
        "page_accuracy": _rate(
            sum(bool(r.page_correct) for r in answerable if r.page_correct is not None),
            sum(1 for r in answerable if r.page_correct is not None),
        ),
        "false_refusal_rate": _rate(
            sum(r.declined for r in answerable), len(answerable)
        ),
        "refusal_recall": _rate(
            sum(r.declined for r in unanswerable), len(unanswerable)
        ),
        "refusal_precision": _rate(
            sum(not r.answerable for r in declined), len(declined)
        ),
        "overall_accuracy": _rate(sum(r.correct for r in scored), len(scored)),
    }

    latency = {}
    for name in ("retrieval_ms", "first_token_ms", "total_ms"):
        values = [getattr(r, name) for r in scored if getattr(r, name) is not None]
        latency[name] = {"p50": percentile(values, 50), "p95": percentile(values, 95)}

    by_category: dict[str, dict] = {}
    for category in sorted({r.category for r in scored}):
        group = [r for r in scored if r.category == category]
        by_category[category] = {
            "n": len(group),
            "accuracy": _rate(sum(r.correct for r in group), len(group)),
            f"hit@{TOP_K}": _rate(
                sum(r.hits.get(f"hit@{TOP_K}", False) for r in group), len(group)
            )
            if group[0].answerable
            else None,
        }

    return {
        "questions": len(results),
        "scored": len(scored),
        "errors": len(results) - len(scored),
        "answerable": len(answerable),
        "unanswerable": len(unanswerable),
        "retrieval": retrieval,
        "generation": generation,
        "latency_ms": latency,
        "by_category": by_category,
        "failed_ids": [r.id for r in scored if not r.correct],
        "invalid_citation_ids": [r.id for r in scored if r.invalid_citations],
        "errored_ids": [r.id for r in results if r.error is not None],
    }


# -- output -------------------------------------------------------------------


def _pct(value: float | None) -> str:
    return "  n/a" if value is None else f"{value * 100:5.1f}%"


def _print_progress(index: int, total: int, r: QuestionResult) -> None:
    if r.error:
        verdict = "ERROR"
    else:
        verdict = "PASS " if r.correct else "FAIL "
    hit = r.hits.get(f"hit@{TOP_K}")
    hit_text = "" if hit is None else f" hit@{TOP_K}={'y' if hit else 'n'}"
    print(
        f"[{index:2}/{total}] {verdict} {r.id} ({r.category}){hit_text} {r.total_ms:.0f}ms"
    )


def print_report(summary: dict, pipeline: Pipeline) -> None:
    ret, gen, lat = summary["retrieval"], summary["generation"], summary["latency_ms"]
    print("\n" + "=" * 62)
    print(f" RAG eval | llm={pipeline.llm.name} reranker={pipeline.reranker.name}")
    print(
        f" {summary['scored']}/{summary['questions']} scored "
        f"({summary['answerable']} answerable, {summary['unanswerable']} unanswerable)"
        + (f" | {summary['errors']} ERRORED" if summary["errors"] else "")
    )
    print("=" * 62)
    print(" RETRIEVAL (answerable only)")
    for k in HIT_AT:
        print(f"   Hit@{k:<2}              {_pct(ret[f'hit@{k}'])}")
    mrr = ret["mrr"]
    print(f"   MRR@{TOP_K}               {'  n/a' if mrr is None else f'{mrr:6.3f}'}")
    print(" ANSWERS")
    print(f"   Answer accuracy      {_pct(gen['answer_accuracy'])}   (answerable)")
    print(f"   Citation rate        {_pct(gen['citation_rate'])}   (of answers given)")
    print(
        f"   Citation validity    {_pct(gen['citation_validity'])}   (no invented pages)"
    )
    print(f"   Page accuracy        {_pct(gen['page_accuracy'])}   (PDF questions)")
    print(
        f"   False refusal rate   {_pct(gen['false_refusal_rate'])}   (lower is better)"
    )
    print(f"   Refusal recall       {_pct(gen['refusal_recall'])}   (unanswerable)")
    print(f"   Refusal precision    {_pct(gen['refusal_precision'])}")
    print(f"   OVERALL ACCURACY     {_pct(gen['overall_accuracy'])}")
    print(" LATENCY (ms)            p50       p95")
    for name, label in (
        ("retrieval_ms", "retrieval"),
        ("first_token_ms", "first token"),
        ("total_ms", "total"),
    ):
        p50, p95 = lat[name]["p50"], lat[name]["p95"]
        print(
            f"   {label:<18} {p50 if p50 is not None else 'n/a':>8} {p95 if p95 is not None else 'n/a':>9}"
        )
    print(" BY CATEGORY             n  accuracy  hit@" + str(TOP_K))
    for category, row in summary["by_category"].items():
        hit = row[f"hit@{TOP_K}"]
        print(
            f"   {category:<18} {row['n']:>3}   {_pct(row['accuracy'])}   {_pct(hit) if hit is not None else '    -'}"
        )
    if summary["failed_ids"]:
        print(f" FAILED: {', '.join(summary['failed_ids'])}")
    if summary["invalid_citation_ids"]:
        print(f" INVALID CITATIONS: {', '.join(summary['invalid_citation_ids'])}")
    if summary["errored_ids"]:
        print(f" ERRORED (excluded from metrics): {', '.join(summary['errored_ids'])}")


def save_report(
    golden: GoldenSet,
    pipeline: Pipeline,
    summary: dict,
    results: list[QuestionResult],
    *,
    label: str | None,
    vector_store: str,
) -> Path:
    RESULTS_DIR.mkdir(exist_ok=True)
    stamp = datetime.now(UTC).strftime("%Y%m%dT%H%M%SZ")
    name = label or f"{pipeline.llm.name}_{pipeline.reranker.name}"
    path = RESULTS_DIR / f"{stamp}_{name}.json"
    report = {
        "run": {
            "timestamp_utc": stamp,
            "golden_set_version": golden.version,
            "corpus": [p.name for p in golden.corpus],
            "llm": pipeline.llm.name,
            "llm_provider_setting": settings.llm_provider,
            "embedder": settings.embedding_provider,
            "reranker": pipeline.reranker.name,
            "top_k": TOP_K,
            "candidates": CANDIDATES,
            "vector_store": vector_store,
        },
        "summary": summary,
        "results": [{**asdict(r), "correct": r.correct} for r in results],
    }
    path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    return path


# -- entry point --------------------------------------------------------------


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python -m evals.run_eval", description=__doc__.split("\n")[0]
    )
    parser.add_argument("--golden", default=str(DEFAULT_GOLDEN))
    parser.add_argument(
        "--reranker",
        choices=available_rerankers(),
        default=None,
        help="override RERANK_PROVIDER for this run (e.g. noop for the ablation)",
    )
    parser.add_argument("--ids", help="comma-separated question ids, e.g. q07,u05")
    parser.add_argument(
        "--skip-ingest", action="store_true", help="reuse chunks already ingested"
    )
    parser.add_argument(
        "--local-qdrant",
        action="store_true",
        help="use an in-process :memory: Qdrant instead of QDRANT_URL "
        "(exact search, same filter code path; nothing leaves this machine)",
    )
    parser.add_argument(
        "--cleanup",
        action="store_true",
        help="delete the eval tenant's chunks at the end",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=6.0,
        help="seconds between questions (free-tier rate limits)",
    )
    parser.add_argument("--label", help="name for the saved report file")
    parser.add_argument("-v", "--verbose", action="store_true")
    return parser


def main() -> int:
    for stream in (sys.stdout, sys.stderr):
        reconfigure = getattr(stream, "reconfigure", None)
        if reconfigure is not None:
            reconfigure(encoding="utf-8", errors="replace")
    args = _build_parser().parse_args()
    logging.basicConfig(
        level=logging.INFO if args.verbose else logging.WARNING,
        format="%(levelname)s %(name)s %(message)s",
    )
    try:
        return asyncio.run(run(args))
    except (VectorStoreError, ProviderError, ValueError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
