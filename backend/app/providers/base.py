"""Provider contracts and error types.

Every vendor sits behind one of the Protocols below — the three AI ones, and
since Phase 6 the billing one. Business logic in `app/core/` depends ONLY on
these shapes, never on a vendor SDK — that is what makes `LLM_PROVIDER=groq` a
config change instead of a refactor.

Hard Rule #2 says "no vendor SDK outside `app/providers/`" without carving out an
exception for non-AI vendors, so Stripe lives here too. The payoff is not
portability — nobody swaps payment processors on a whim — it is testability:
`BillingProvider` has a fake implementation, so the webhook tests that Hard Rule
#4 demands be written FIRST run with no network, no Stripe account, and no
secret. A billing test suite that needs live credentials is a billing test suite
that gets skipped.

Protocol (not ABC) on purpose: implementations satisfy these structurally, so
`llm/gemini.py` never imports this module. The dependency arrow points one way
(core -> contract), and vendor code stays a leaf of the tree.

The exceptions, by contrast, ARE imported by implementations: every provider
translates its SDK's private error types into these, so the API layer has one
small set of failures to map to HTTP codes.
"""

from collections.abc import AsyncIterator
from dataclasses import dataclass
from datetime import datetime
from typing import Literal, Protocol, runtime_checkable

# --------------------------------------------------------------------------
# Errors
# --------------------------------------------------------------------------


class ProviderError(Exception):
    """Base for every provider failure.

    `retryable` is the important field: it is what lets Phase 3 fall back
    Gemini -> Groq automatically. A rate limit or a timeout is worth retrying
    on another provider; a malformed prompt or a bad API key is not, and
    retrying it just burns the fallback's quota too.
    """

    retryable: bool = False

    def __init__(self, message: str, *, provider: str) -> None:
        super().__init__(message)
        self.provider = provider

    def __str__(self) -> str:
        return f"[{self.provider}] {super().__str__()}"


class ProviderAuthError(ProviderError):
    """Missing/invalid credentials. Never retryable — the key is wrong."""


class ProviderRateLimitError(ProviderError):
    """Quota or requests-per-minute exceeded. Free tiers hit this often."""

    retryable = True


class ProviderTimeoutError(ProviderError):
    """Provider did not respond within the configured deadline."""

    retryable = True


class ProviderUnavailableError(ProviderError):
    """5xx, connection refused, model still loading (Ollama does this)."""

    retryable = True


class ProviderInvalidRequestError(ProviderError):
    """We sent something the provider rejected: context too long, bad model
    name, unsupported parameter. Our bug, not theirs — never retryable."""


class ProviderSignatureError(ProviderError):
    """A webhook payload failed signature verification.

    Its own type rather than reusing `ProviderAuthError`, because the two mean
    opposite things and must map to different HTTP responses. `ProviderAuthError`
    is "OUR credential is wrong" — a 500, since only we can fix it. This is
    "THIS REQUEST is not from the vendor" — a 400, and quite possibly someone
    trying to grant themselves a plan by POSTing to the webhook endpoint.
    """


# --------------------------------------------------------------------------
# Shared value types
# --------------------------------------------------------------------------

Role = Literal["system", "user", "assistant"]


@dataclass(frozen=True)
class Message:
    """One turn of a conversation.

    Frozen because a message is a historical fact: once it is in the transcript
    nothing should mutate it. Deliberately vendor-neutral — Gemini calls the
    assistant role "model" and nests content in `parts`; translating to that
    shape is each provider's private job, not the caller's.
    """

    role: Role
    content: str


# (index_into_the_input_list, relevance_score). Indexes rather than the text
# itself so the caller can map a result straight back to its own chunk objects
# (with document_id, page, source) without string matching.
ScoredIndex = tuple[int, float]


# --------------------------------------------------------------------------
# Contracts
# --------------------------------------------------------------------------


@runtime_checkable
class LLMProvider(Protocol):
    """Generates the final grounded answer.

    Stream-only by design: a chat UI must show tokens as they arrive, and a
    non-streaming call is trivially built from a stream (join the chunks) while
    the reverse is impossible. One method, so there is one thing to implement
    when a new vendor appears.
    """

    name: str

    async def stream(
        self,
        system: str,
        messages: list[Message],
        max_tokens: int,
    ) -> AsyncIterator[str]:
        """Yield answer text incrementally. Raises ProviderError subclasses."""
        ...


@runtime_checkable
class EmbeddingProvider(Protocol):
    """Turns text into vectors for similarity search."""

    name: str
    model: str
    dimension: int
    """Vector width (bge-small=384, openai-3-large=3072). Qdrant collections are
    created with a fixed size, so this value is written to the DB per chatbot;
    changing embedder means re-embedding, never silently mixing dimensions."""

    async def embed_documents(self, texts: list[str]) -> list[list[float]]:
        """Batch-embed chunks at ingestion time. Returns one vector per input,
        in input order — callers zip results back onto their chunks positionally."""
        ...

    async def embed_query(self, text: str) -> list[float]:
        """Embed a single search query.

        Separate from embed_documents because asymmetric models (bge, e5)
        require a prefix like "Represent this sentence for searching..." on the
        query but not on the documents. Same model, different instruction —
        using the wrong one measurably hurts retrieval.
        """
        ...

    def count_tokens(self, text: str) -> int:
        """Length of `text` in THIS model's tokens.

        Belongs on the embedder because the answer is a property of the model,
        not of the text: bge-small and text-embedding-3 tokenize the same string
        into different counts, so a generic tokenizer would be confidently wrong
        the moment EMBEDDING_PROVIDER changes. The chunker consumes this to size
        chunks against the real `dimension`-bearing model's context window,
        rather than guessing from character count.

        Getting it wrong is silent. Text past the model's window is truncated
        during encoding with no error — you embed a chunk, store the vector, and
        the tail of the text simply is not in it.

        SYNC, unlike every other method on this Protocol. That asymmetry is the
        point: `async` here marks I/O, not expense. Tokenization is microseconds
        of pure CPU with no network and no model forward pass, and the chunker
        calls it thousands of times inside a tight recursive loop — making it a
        coroutine would force awaits through that entire call path and buy
        nothing, since there is no I/O to overlap with.
        """
        ...


@runtime_checkable
class RerankProvider(Protocol):
    """Second-stage relevance scoring over retrieval candidates.

    Vector search is a bi-encoder: query and document are embedded separately,
    so their comparison is approximate but precomputable and fast. A reranker is
    a cross-encoder: it reads query and document TOGETHER, which is far more
    accurate and far too slow to run over a whole collection. Hence the shape of
    the pipeline — search wide (top-40), rerank narrow (top-6).
    """

    name: str

    async def rerank(
        self,
        query: str,
        docs: list[str],
        top_k: int,
    ) -> list[ScoredIndex]:
        """Return at most `top_k` (index, score) pairs, highest score first.

        Indexes refer to positions in `docs`. Scores are comparable only within
        one call and one provider — they are for ordering, not for thresholding
        across providers.
        """
        ...


# --------------------------------------------------------------------------
# Billing (Phase 6)
# --------------------------------------------------------------------------
#
# Sync, unlike the three AI contracts above. Every billing call happens in a
# request handler declared `def` rather than `async def`, so FastAPI runs it in
# a threadpool and a blocking SDK call cannot stall the event loop. That matches
# both the Stripe SDK's default surface and the sync SQLAlchemy `Session` the
# rest of the app already uses. The AI providers are async because they stream;
# billing does two round-trips per upgrade and never streams anything.


@dataclass(frozen=True)
class CheckoutSession:
    """Where to send the browser to pay.

    `id` is kept for logging only. The handler returns `url` and nothing else —
    a Checkout session id is not secret, but it is also not useful to a client,
    and the smaller the payload the fewer things a frontend can start depending
    on.
    """

    id: str
    url: str


@dataclass(frozen=True)
class PortalSession:
    """Where to send the browser to manage an existing subscription."""

    url: str


@dataclass(frozen=True)
class SubscriptionSnapshot:
    """The vendor's current answer about one subscription, vendor-neutrally.

    Deliberately flat and primitive. `core/billing.py` maps `price_id` to a
    `PlanTier` and `status` to an entitlement; nothing downstream ever sees a
    Stripe object, which is what keeps `PlanTier` from quietly becoming a Stripe
    concept.
    """

    subscription_id: str
    customer_id: str
    price_id: str
    status: str
    current_period_end: datetime | None
    cancel_at_period_end: bool


@dataclass(frozen=True)
class BillingEvent:
    """One verified webhook event, reduced to what the handler acts on.

    Note what is NOT here: the subscription's status, plan or period. Those are
    deliberately omitted so the handler cannot act on them, because event
    payloads are point-in-time snapshots and events arrive OUT OF ORDER. A
    replayed `subscription.updated` carries stale data that would happily undo a
    later cancellation. Carrying only identifiers forces the handler to re-read
    current state via `fetch_subscription`, which is ordering-proof by
    construction.

    `client_reference_id` is our own org id, round-tripped through Checkout. It
    is how the very first event — where no `stripe_customer_id` exists locally
    yet — knows which org just paid.
    """

    id: str
    type: str
    customer_id: str | None
    subscription_id: str | None
    client_reference_id: str | None


class BillingError(ProviderError):
    """Base for billing failures. Subclasses reuse the AI provider hierarchy
    (`ProviderAuthError`, `ProviderUnavailableError`, `ProviderSignatureError`)
    so the API layer maps one small set of exceptions, not two."""


@runtime_checkable
class BillingProvider(Protocol):
    """Payments, subscriptions and their webhooks.

    Four operations, which is the entire surface Phase 6 needs. Notably absent:
    anything that reads a price list, creates a product, or issues a refund.
    Those are done once, by a human, in the Stripe dashboard — putting them in
    code would mean the app can create billable objects, and an app that can
    invent prices is an app that can invent them during a bad deploy.
    """

    name: str

    def create_checkout_session(
        self,
        *,
        price_id: str,
        client_reference_id: str,
        success_url: str,
        cancel_url: str,
        customer_id: str | None = None,
        customer_email: str | None = None,
    ) -> CheckoutSession:
        """Start a hosted payment flow for one price.

        `customer_id` is passed when the org has paid before, so a returning
        customer keeps one identity, one saved card and one invoice history
        instead of accumulating a new vendor customer per upgrade.
        """
        ...

    def create_portal_session(
        self, *, customer_id: str, return_url: str
    ) -> PortalSession:
        """Open the vendor's own subscription-management UI.

        Cancellation, plan switches and card updates all live there rather than
        in our dashboard. That is not laziness: those flows involve proration,
        tax, dunning and regional payment rules, and reimplementing them is how
        you end up charging someone twice in a currency you do not handle.
        """
        ...

    def parse_event(self, *, payload: bytes, signature: str) -> BillingEvent:
        """Verify a webhook's signature and reduce it to a `BillingEvent`.

        Verification is the whole point, and it must happen against the RAW
        request body — see `api/billing.py`. Raises `ProviderSignatureError` if
        the payload is not authentically from the vendor, which includes the
        replay case, since the signature covers a timestamp.
        """
        ...

    def fetch_subscription(self, subscription_id: str) -> SubscriptionSnapshot:
        """Read the subscription's CURRENT state from the vendor.

        Called on every subscription event instead of trusting the event body.
        Costs one API round-trip per webhook and buys immunity to out-of-order
        delivery — a trade worth making, because the failure it prevents
        (a stale event resurrecting a cancelled org's paid plan) is silent,
        and the cost it pays (~100ms on a webhook nobody is waiting for) is not.
        """
        ...
