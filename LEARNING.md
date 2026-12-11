
# LEARNING.md

My revision notebook for this project. Every important concept, library, and
design decision gets ONE entry here (max ~1 page). By the end, this file is my
interview prep for RAG / backend / SaaS engineering.

Rules: no duplicates (extend existing entries), keep the template order,
math only where it truly applies, always fill "Why not alternatives".

---

## TEMPLATE (copy for each new concept)

### <Concept / Library Name>            [Phase N]
**What it is** — 2–4 lines.
**Problem it solves** — what breaks without it, in THIS project.
**Intuition** — one real-world analogy.
**How it works** — 3–6 steps.
**Math (if any)** — formulas + what each symbol means.
**Complexity** — time / space (if algorithmic).
**Why we chose it / Why not alternatives** — vs 2–3 real options, with tradeoffs.
**Internal working** — high-level, no source dumps.
**Common bugs** — mistakes + how I'd debug them. (Grows as I hit real bugs.)
**Interview questions** — 5–8.
**Mini exercise** — one small task I can do by hand.
**5 takeaways.**

---

## EXAMPLE ENTRY (the quality bar — Claude Code: match this)

### Vector Embeddings & Cosine Similarity            [Phase 1]
**What it is** — An embedding model maps text to a vector (list of numbers,
here 384-dim from bge-small) so that similar meanings land close together in
space. Search becomes geometry.
**Problem it solves** — Keyword search can't tell that "refund policy" and
"money back rules" mean the same thing. We need meaning-based retrieval to find
the right chunks for the LLM.
**Intuition** — A map of ideas: every sentence gets GPS coordinates; related
sentences are neighbors, unrelated ones are far apart.
**How it works** — 1) Tokenize text. 2) Transformer encoder produces token
vectors. 3) Pool (mean/CLS) into one sentence vector. 4) Normalize. 5) Compare
vectors with cosine similarity; nearest = most relevant.
**Math** — cos(θ) = (A·B)/(||A||·||B||), where A·B = Σ aᵢbᵢ. Ranges −1…1;
higher = more similar. If vectors are L2-normalized (||A||=1), cosine equals
the dot product — which is why vector DBs normalize once at insert and then do
cheap dot products. Contrast: Euclidean distance measures length AND direction;
cosine ignores magnitude, which suits text (a long and short sentence about the
same topic should still match).
**Complexity** — one comparison O(d); brute-force search O(N·d). Qdrant's HNSW
index makes it ~O(log N) per query (see HNSW entry).
**Why bge-small / why not alternatives** — Free + local + better than MiniLM
(what Sage used). vs OpenAI text-embedding-3-large: higher quality but paid and
data leaves our machine — our provider factory lets us swap later by env var.
vs plain BM25 keyword search: catches exact terms but misses synonyms; hybrid
is a later upgrade.
**Internal working** — bge-small is a small BERT-style encoder fine-tuned with
contrastive learning: pull (query, relevant passage) pairs together, push
irrelevant apart in the vector space.
**Common bugs** — (1) Mixing vectors from two different models in one
collection → nonsense results; that's why dimension + model name live in the DB
per bot. (2) Forgetting to use the query-prefix some BGE models expect →
silently worse retrieval. (3) Comparing unnormalized vectors with dot product →
long texts win unfairly.
**Interview Qs** — Why cosine over Euclidean for text? What does dimensionality
trade off? How is an embedding model trained (contrastive loss)? Why can't you
compare embeddings from different models? Dense vs sparse retrieval? What
happens to recall as chunks get longer?
**Mini exercise** — Compute cosine similarity of A=[1,2,2], B=[2,1,2] by hand;
then verify with numpy.
**Takeaways** — meaning→geometry · cosine ignores length · normalize once, dot
product forever · never mix models in one index · quality of embeddings caps
quality of RAG.

**Extension — asymmetric vs symmetric embedders** *(added Phase 1, at
`embeddings/openai_embed.py`; names the concept behind Common Bug #2 above)*
An **asymmetric** model encodes queries and passages *differently*: bge is
trained with `"Represent this sentence for searching relevant passages: "` glued
to the query side and nothing on the passage side. A **symmetric** model
(OpenAI's, most sentence-similarity models) encodes both sides identically.
Why it matters: getting it wrong never errors. Embedding a query as if it were a
passage yields a perfectly valid vector that just sits slightly off in the space
— recall drops on exactly the short queries real users type, with no log line to
follow, and you go looking in the chunker. This is why `EmbeddingProvider` has
two methods (`embed_documents`, `embed_query`) instead of one: it costs a
symmetric provider a single delegating line and saves an asymmetric one from a
silent regression. When a contract's cost is that lopsided, pay it at the cheap
end. Rule of thumb: check the model card for a prescribed query instruction
before using a new embedder — if there is one, it is asymmetric.

---

## CONCEPT QUEUE (Claude Code: add each as we reach it; tick when written)

**Phase 0** — [x] Docker & docker-compose · [x] env-based config
(pydantic-settings) · [x] Alembic migrations · [x] pre-commit/linting
**Phase 1** — [x] Embeddings & cosine similarity · [x] Chunking & overlap
(why size matters for recall vs precision) · [x] Tokenization & subword
vocabularies · [x] HNSW / vector indexes ·
[x] Two-stage retrieval & rerankers (cross-encoder vs bi-encoder — the math of
why rerank wins) · [x] Grounded prompting & hallucination control ·
[x] Protocols/interfaces (structural typing) · [x] the factory pattern ·
[x] async/await in Python
**Phase 2** — [x] Multi-tenancy & payload-filter isolation · [x] JWT & Clerk
auth (what's inside a JWT, signature verification) · [x] Celery task queues
(broker, worker, ack, retry) · [x] SQLAlchemy ORM & sessions
**Phase 3** — [x] SSE streaming (vs WebSockets vs polling) · [x] Rate limiting
& metering (token bucket) · [x] Idempotency
**Phase 4** — [x] React/Next.js mental model (server vs client components) ·
[x] Optimistic UI & rollback · [x] Polling · [ ] Tailwind basics ·
[x] N+1 queries & correlated subqueries · [x] Credential rotation & revocation ·
[x] Accessible charts & meters
**Phase 5** — [ ] iframes, postMessage & CORS (why the widget is sandboxed)
**Phase 6** — [x] Stripe subscriptions & webhooks (why webhooks, signature
verification, replay attacks)
**Phase 7** — [ ] Reverse proxy & HTTPS (Caddy) · [ ] p50/p95 latency & basic
observability · [x] RAG evaluation (Hit@k, MRR, refusal precision/recall)

---

(new entries below)

---

### Docker & docker-compose            [Phase 0]
**What it is** — Docker packages a program together with its OS-level
dependencies into an *image*; running that image gives an isolated *container*.
Compose is a YAML file declaring several containers and their wiring so one
command starts a whole environment.
**Problem it solves** — This project needs Postgres, Redis, and Qdrant at
specific versions. Installing them natively on Windows means version drift, no
clean reset, and a painful migration when the app moves to the Oracle ARM box.
**Intuition** — An image is a recipe; a container is one meal cooked from it.
Throwing away the meal doesn't harm the recipe, and everyone cooking from the
same recipe gets the same dish.
**How it works** — 1) An image is built as read-only layers, each a filesystem
diff. 2) Running it adds a thin writable layer on top. 3) The kernel isolates
the process via namespaces (PID, network, mount) and limits it via cgroups.
4) Compose creates a private network where services resolve each other by
service name. 5) Named volumes hold data outside the container's writable
layer, so it survives the container's death.
**Math** — None. Only `interval × retries` = worst-case healthcheck detection
time (5s × 10 = 50s in our compose file).
**Why we chose it / alternatives** — vs native installs: reproducible and
disposable, at the cost of a background daemon and some RAM. vs full VMs (Vagrant):
containers boot in ~0.1s versus ~30s and use megabytes not gigabytes, but share
the host kernel so isolation is weaker — fine for local infrastructure, not for
running untrusted tenant code. vs cloud-only dev (Neon + Qdrant Cloud from day
one): no local setup at all, but you can't work offline and free tiers throttle.
**Internal working** — Containers are ordinary Linux processes with restricted
views of the system. Namespaces control *what a process can see* (its own PID
tree, network stack, filesystem root); cgroups control *how much it can use*
(CPU, memory). There is no hardware virtualization. On Windows, Docker Desktop
runs a Linux VM underneath, which is why the daemon must be running first.
**Common bugs** — (1) Changing `POSTGRES_PASSWORD` after first boot appears to
do nothing — the init script only runs on an empty data directory; fix with
`down -v`, which destroys local data. (2) `docker compose down -v` wipes named
volumes; `down` alone preserves them. (3) **Silent port hijack on Windows (hit
this for real, Phase 0).** A natively-installed PostgreSQL Windows service
already held 5432. On Linux a second `bind()` to a taken port is refused; on
Windows it is *allowed* unless the first socket set `SO_EXCLUSIVEADDRUSE`, which
the Postgres installer does not. So Docker bound 5432 too, reported success, and
`docker compose ps` showed `healthy` — while the app's connections reached the
*native* server, which has no `ragsaas` role. Postgres reports a missing role as
`password authentication failed` (to prevent username enumeration), which sends
you hunting for a credential bug that doesn't exist. Diagnose with
`netstat -ano | findstr :5432` — **two PIDs is the tell** — then `tasklist /FI
"PID eq <pid>"`. Fix: move the *host* side only (`"5433:5432"`). Also: verify
with `select version()`; the container reports `linux-musl`, a native Windows
server reports `windows`. (4) Using
`localhost` in a *container's* config to reach another container; inside the
compose network the hostname is the service name. (5) `:latest` tags making a
rebuild silently upgrade your database — always pin.
**Interview Qs** — Container vs VM? What do namespaces and cgroups each do?
Image vs container? Why are images layered, and how does that help caching?
Why is `down -v` dangerous? How do containers on a compose network find each
other? Why should logs go to stdout rather than a file inside the container?
**Mini exercise** — Run `docker compose up -d`, write a row into Postgres via
`docker exec`, then `docker compose down` followed by `up` and confirm the row
survived. Then `down -v`, `up`, and confirm it's gone.
**Takeaways** — image = recipe, container = meal · volumes are the only durable
part · service name is the hostname · pin every tag · healthcheck ≠ started ·
shares the host kernel, so isolation is cheaper but weaker than a VM.

---

### Env-based config & pydantic-settings            [Phase 0]
**What it is** — A library that loads environment variables and `.env` files
into a typed Python class, coercing and validating each value, and refusing to
start the app when something is missing or malformed.
**Problem it solves** — Secrets must never be in code (Hard Rule #1), and the
same codebase must run locally, in CI, and in production with different
databases and providers. Scattered `os.getenv` calls give untyped strings,
silent `None`s, and no way to enumerate what config the app even has.
**Intuition** — A building's electrical panel: every circuit terminates in one
labelled box instead of random junctions hidden behind the walls.
**How it works** — 1) Declare a `Settings(BaseSettings)` class, one field per
variable. 2) At instantiation, each field is resolved by precedence: real env
var → `.env` file → default. 3) The raw string is coerced to the declared type
(`int`, `Literal[...]`). 4) Validation failures raise `ValidationError` listing
every bad field at once. 5) `@lru_cache` makes it a per-process singleton.
**Math** — None.
**Why we chose it / alternatives** — vs raw `os.getenv`: free validation, typing,
and a single discoverable schema, at the cost of a dependency. vs
`python-dotenv` alone: that only loads `.env` into `os.environ` and still leaves
you with untyped strings. vs a config file (YAML/TOML) committed to the repo:
easy to read but tempts you into committing secrets and doesn't match how
containers inject config. The Twelve-Factor App principle is that config lives
in the environment precisely because that's what differs between deployments.
**Internal working** — Built on pydantic v2, whose validation core is compiled
Rust (`pydantic-core`). `BaseSettings` subclasses the normal model and adds
settings *sources*, tried in priority order. Field names map to env vars
case-insensitively.
**Common bugs** — (1) A stale exported shell variable silently beating your
`.env`, because real env vars have higher precedence — check `echo $VAR` first.
(2) `extra="ignore"` hiding typos: `DATABSE_URL` in `.env` is not an error, the
field just uses its default and you connect to the wrong database. (3) Import-time
instantiation means *any* import of the app requires valid config, including in
tests — expose `get_settings()` so tests can `cache_clear()`. (4) Adding a
required field without updating `.env.example`, breaking everyone else's startup.
**Interview Qs** — Why validate config at startup instead of on first use? What
is the precedence order of config sources and why does the env var win? Why is
`.env` inappropriate for production secrets? What does the Twelve-Factor App say
about config? How would you handle a secret that must be rotated without a
restart? Why cache the settings object?
**Mini exercise** — Set `APP_ENV=prod` (invalid — the `Literal` expects
`production`) and run `pytest`. Read the `ValidationError` carefully: note that
it names the field, the invalid value, and the permitted set.
**Takeaways** — one panel, not many junctions · fail fast at boot beats failing
at 2am · env var > .env > default · types catch what strings hide · `.env` is a
dev convenience, secrets managers are the production answer.

---

### Alembic migrations            [Phase 0]
**What it is** — A schema migration tool for SQLAlchemy. It compares your ORM
models against the live database and generates a numbered, reversible Python
script containing the SQL needed to close the gap.
**Problem it solves** — Databases hold state, so you can't just redeploy a new
schema the way you redeploy code. Without migrations, your laptop's schema and
production's drift apart with no record of why, and Hard Rule #5 exists to stop
exactly that.
**Intuition** — Git for table structure: every schema change is a commit you can
replay forward or roll back.
**How it works** — 1) `env.py` imports your models so `Base.metadata` holds every
table. 2) `alembic revision --autogenerate` reflects the live schema and diffs
it against that metadata. 3) It writes a script with `upgrade()` and
`downgrade()`. 4) You read and correct it. 5) `alembic upgrade head` runs
pending scripts in order and records each in the `alembic_version` table, so
they never run twice.
**Math** — Not maths, but the structure matters: migrations form a singly linked
list via each script's `down_revision` pointer, becoming a DAG when branches
merge. `head` is the tail; `base` is the start.
**Why we chose it / alternatives** — vs `Base.metadata.create_all()`: that only
creates *missing* tables and never alters existing ones, so it silently does
nothing the moment you add a column — acceptable for throwaway test DBs, unsafe
for real data. vs hand-written SQL files: total control but no autogeneration,
no ordering guarantees, and no rollback. vs Django migrations: excellent, but
tied to Django's ORM. Alembic is written by SQLAlchemy's author and is the
standard for this stack.
**Internal working** — The `alembic_version` table stores exactly one row: the
current revision ID. On `upgrade`, Alembic reads it, walks the script chain from
there to `head`, and executes each `upgrade()` inside a transaction — Postgres
supports transactional DDL, so a failed migration rolls back cleanly rather than
leaving a half-changed schema.
**Common bugs** — (1) **Autogenerate cannot detect renames** — it sees a drop
plus an add, which destroys that column's data; hand-edit to
`op.alter_column(..., new_column_name=...)`. (2) A model not imported into the
registry is absent from the metadata, so Alembic proposes `DROP TABLE` for it —
always read generated migrations before running them. (3) Type changes are
ignored without `compare_type=True`. (4) Editing an already-applied migration
instead of writing a new one, so machines that ran the old version never get the
fix. (5) Running Alembic from the wrong directory, breaking `import app`.
**Interview Qs** — Why not `create_all()`? How do you rename a column with zero
downtime? What's in `alembic_version` and why? How does Alembic know which
migrations are pending? What can autogenerate not detect? Why does putting the
DB URL in `alembic.ini` matter? How would you roll back a bad migration in
production?
**Mini exercise** — Once Phase 2 adds a model, run `--autogenerate`, then read
the generated script line by line and predict the exact SQL before running
`upgrade head --sql` to check yourself.
**Takeaways** — schema needs version control as much as code does · autogenerate
is a draft, not an authority · renames are the trap · never edit an applied
migration · expand/contract is how you change schema without downtime.

---

### Linting, formatting & pre-commit hooks            [Phase 0]
**What it is** — A linter (ruff) analyses code without running it to find bugs
and style violations; a formatter (black) rewrites code into one canonical
style; pre-commit runs both automatically before each commit and blocks it on
failure.
**Problem it solves** — This project has hard architectural rules (no vendor SDK
outside `app/providers/`, no secrets in code). Automated checks enforce what
discipline forgets, and they catch real bugs — unused variables, shadowed names,
mutable default arguments — before the code ever runs.
**Intuition** — A spellchecker that won't let you hit send on the email.
**How it works** — 1) `pre-commit install` writes a script into
`.git/hooks/pre-commit`. 2) On `git commit`, git runs it. 3) pre-commit builds
each tool in its own isolated environment at the pinned `rev`. 4) Each hook runs
against **staged files only**. 5) A hook that modifies a file fails the commit
so you can review the change, re-stage, and commit again.
**Math** — None.
**Why we chose it / alternatives** — ruff vs flake8+isort+pyupgrade+bugbear: ruff
is one Rust binary replacing all of them at roughly 100× the speed, so it stays
fast enough to run on every save. black vs manual style review: black has
essentially no options, which sounds restrictive but ends all formatting debate —
its real value is social, not technical. Hooks vs CI-only: hooks fail in ~2s
locally, CI fails minutes later after a push; but hooks are skippable with
`--no-verify`, so CI must remain the actual enforcement point. Use both.
**Internal working** — ruff parses source into an AST and matches rule patterns
against it, which is why it finds semantic issues (an unused import) rather than
just textual ones. black parses to an AST, discards your formatting entirely,
and re-prints from the tree — the reason its output is deterministic regardless
of input formatting.
**Common bugs** — (1) Enabling two formatters (we briefly had `ruff-format` *and*
black) so each commit churns files back and forth. (2) Forgetting
`pre-commit install` — the config file alone does nothing, and everyone assumes
the hooks are running. (3) Hook order: `ruff --fix` must precede black, or ruff
can rewrite an import and leave it unformatted. (4) Both E501 (line length) and
black enabled, producing contradictory demands — hence `ignore = ["E501"]`.
(5) Hooks see only staged files, so partial staging can commit unchecked code.
**Interview Qs** — Linter vs formatter vs type checker? Why run checks in a hook
if CI already does? What class of bugs can a linter catch that tests can't, and
vice versa? Why is black deliberately non-configurable? How do you introduce a
formatter to a large existing codebase without one giant diff? Why pin hook
versions?
**Mini exercise** — Write a function with a mutable default argument
(`def f(x, acc=[])`), then run `ruff check` and read rule B006. Work out for
yourself why that default is shared across calls.
**Takeaways** — automate what discipline forgets · one formatter, never two ·
lint before format · hooks for speed, CI for authority · black's value is that
it ends the argument.
---

### Interfaces, Protocols & structural typing            [Phase 1]
**What it is** — An *interface* is a promised set of methods, separated from any
particular implementation. Python offers two ways to express one: `ABC` (nominal
— you must inherit) and `typing.Protocol` (structural — you must merely *match
the shape*). We use `Protocol` in `app/providers/base.py` for the three contracts
`LLMProvider`, `EmbeddingProvider`, `RerankProvider`.
**Problem it solves** — Without an interface, `core/retrieval.py` would call
`google.generativeai` directly and "swap to Groq" would mean rewriting business
logic in a dozen places. PLAN §3's whole selling point — swap a provider by
editing one env var — only exists because the code above the boundary knows a
*shape*, not a vendor. It also makes tests possible: a fake embedder that returns
fixed vectors satisfies the Protocol, so `core/` can be tested with no model
downloaded and no network.
**Intuition** — A wall socket. It defines the plug shape, not the power station.
Coal, solar, nuclear behind it — your lamp is unchanged. And notably the *lamp*
manufacturer defined the plug, not the power station: the consumer owns the
interface.
**How it works** — 1) Declare a class inheriting `Protocol` with method
signatures and `...` bodies. 2) Consumers annotate parameters with that Protocol
type. 3) Implementations define matching methods, *without importing or
inheriting* the Protocol. 4) A static checker (mypy/Pyright) verifies the shapes
line up. 5) At runtime nothing happens — Python just calls the method. 6)
Optionally `@runtime_checkable` enables `isinstance`, which checks method *names
only*.
**Math (if any)** — None.
**Complexity** — None at runtime; Protocols vanish after type-check.
**Why we chose it / Why not alternatives** — *vs `ABC`*: ABC would force
`class GeminiLLM(LLMProvider)`, making the vendor file import the abstraction —
the dependency arrow points both ways, and the base class becomes a magnet for
"shared" logic that quietly turns vendor-specific. ABC's win is a real runtime
error if a method is missing; we trade that for one-way dependencies. *vs plain
duck typing (no annotations)*: works until someone renames a method and nothing
catches it until production. *vs a single big `LLMClient` class with `if
provider == "gemini"` branches*: every new provider edits the same file, the
class grows all vendors' quirks, and testing needs the whole thing — this is the
exact code smell the factory pattern exists to remove.
**Internal working** — `Protocol` subclasses are ordinary classes with
`_is_protocol = True` and a `__subclasshook__` that (when `@runtime_checkable`)
compares attribute *names* via `hasattr`. Type checkers do the real work
statically, comparing parameter types, count, and return type — and they check
methods **contravariantly** in arguments, covariantly in returns, which is why an
implementation may widen a parameter type but not narrow it.
**Common bugs** — (1) Assuming `Protocol` enforces anything at runtime: a
missing method is an `AttributeError` at first call, not at class definition.
(2) Trusting `isinstance` with `@runtime_checkable` — it ignores signatures
entirely, so a wrong-arity `stream()` passes. (3) `async def` + `yield` makes an
async *generator*: the body doesn't run until the first `async for`, so a
try/except around the *call* catches nothing — wrap the iteration.
(4) Adding a method to the Protocol and forgetting an implementation: silent
until that provider is selected, which is why every provider needs at least a
smoke test.
**Interview questions** — Protocol vs ABC, and when would you pick each? What is
structural vs nominal typing? Does Python enforce Protocols at runtime? What does
`@runtime_checkable` actually check? Why is it valuable that the implementation
doesn't import the interface? How would you unit-test code that depends on a paid
LLM API? What is the Dependency Inversion Principle and how does this file show
it? Why do we return `AsyncIterator[str]` instead of `str`?
**Mini exercise** — Write a `Protocol` with one method, then a class that
implements it with a *different* parameter type. Confirm the code runs fine, then
run mypy and read the error. That gap between "runs" and "type-checks" is the
whole lesson.
**Takeaways** — interfaces belong to the consumer, not the vendor · structural
typing keeps the dependency arrow one-way · Protocols are compile-time only ·
`isinstance` on a Protocol is a smoke test, not validation · the interface is
what makes the code testable without the vendor.

---

### async/await, the event loop & blocking work            [Phase 1]
**What it is** — `async def` defines a *coroutine*: a function that can pause at
an `await` and hand control back to an **event loop**, which then runs some other
ready coroutine. One thread, many in-flight operations. `asyncio.to_thread(fn)`
is the escape hatch for code that can't pause — it runs `fn` on a worker thread
and gives you something awaitable.
**Problem it solves** — A chat request spends almost all its time *waiting*:
waiting on Qdrant, waiting on the LLM's token stream. With ordinary blocking
code, one user waiting 4 seconds for Gemini occupies a whole thread; 100
concurrent chats need 100 threads. With async, those 100 waits cost almost
nothing and one process serves them all. That is why FastAPI is async and why
`EmbeddingProvider.embed_query` is `async` even though bge runs locally.
**Intuition** — A waiter in a restaurant. They don't stand at your table while
the kitchen cooks — they take your order and serve four other tables while
waiting. `await` is "put this order in and go do something useful." A blocking
call is a waiter who stands frozen at one table; the other tables starve.
**How it works** — 1) Calling a coroutine returns a coroutine object; nothing
runs yet. 2) `await`ing it (or wrapping in a Task) hands it to the event loop.
3) The loop runs it until the next `await` on something not-yet-ready. 4) The
coroutine yields control; the loop runs other ready tasks. 5) When the awaited
thing completes (socket readable, thread finished), the loop resumes the
coroutine exactly where it paused. 6) Cooperative, not preemptive — a coroutine
that never awaits **never gives the loop a turn**.
**Math (if any)** — None. But the intuition is Little's Law: throughput =
concurrency ÷ latency. Async raises achievable concurrency for I/O-bound work
without raising thread count.
**Complexity** — Task switch is a function return, ~microseconds; a thread
context switch is ~10–100× costlier and each thread costs ~8MB of stack.
**Why we chose it / Why not alternatives** — *vs threads-per-request*: memory
and context-switching cost, plus real race conditions on shared state; async has
no preemption, so between two `await`s your code is atomic. *vs processes*: the
right answer for CPU-bound work (and what Celery gives us in Phase 2), but far
too heavy per request. *vs sync FastAPI endpoints*: FastAPI will run a `def`
endpoint in a threadpool automatically, which is fine — but SSE streaming in
Phase 3 fundamentally wants an async generator, so async is the through-line.
**Internal working** — Coroutines are built on generators: `await` compiles to a
`yield` that bubbles a "not ready yet" signal up to the loop, carrying a future.
The loop keeps a ready queue plus an OS readiness poller (`epoll`/IOCP). Native
extensions like torch and numpy release the GIL inside their C kernels, which is
exactly why `asyncio.to_thread` works for embedding: the math genuinely runs in
parallel on another core. Pure-Python CPU work does not benefit — that needs a
process.
**Async generators (added Phase 1, `llm/gemini.py`)** — An `async def` containing
`yield` is an async *generator*, and it is how every LLM provider streams. Three
properties matter: (a) **laziness** — calling it runs none of the body, so a
`try/except` around the *call* is dead code and the error escapes from the
`async for` instead; (b) **incremental production** — tokens are forwarded as
they arrive, which is why a user sees text after ~200ms instead of after the
whole generation; (c) **suspension** — a consumer that breaks out of the loop
early leaves the generator paused, so cleanup belongs in `finally` or
`async with`. Verified in this project: `gemini.stream('sys', [], 100)` with
deliberately invalid arguments returned normally and raised only on the first
iteration. Related but distinct: an SDK method may be a *coroutine that returns*
an `AsyncIterator` rather than being an async generator itself — google-genai's
`generate_content_stream` is exactly this, so it needs `await` first and then
`async for`. `inspect.iscoroutinefunction` / `inspect.isasyncgenfunction` tell
you which you are holding; guessing produces a confusing `TypeError`.
**Common bugs** — (1) A blocking call inside `async def` (`requests.get`,
`time.sleep`, `model.encode`) freezes *every* request in the process; symptom is
"everything is slow when one thing is slow." Fix: async client, or
`asyncio.to_thread`. (2) Forgetting `await` — you get a coroutine object,
often silently truthy, and the work never runs; ruff/mypy catch it. (3)
Expecting a lazy `async def ... yield` generator to run at call time — its body
starts on first `async for`, so exceptions surface at iteration, not at the call.
(4) `asyncio.Lock` is not thread-safe and `threading.Lock` blocks the loop —
they are not interchangeable. (5) Assuming `async` makes CPU-bound code faster;
it makes it *worse* by adding overhead to something that still blocks.
**Interview questions** — What exactly does `await` do? Difference between
concurrency and parallelism, and which does asyncio give you? Why doesn't the GIL
stop `asyncio.to_thread` from helping with torch? What happens if you call
`time.sleep(5)` in an async endpoint? When would you choose a process pool over a
thread pool? Why is `async` a good fit for an LLM proxy specifically? How do you
run several provider calls concurrently (`asyncio.gather`)? What is a coroutine
object before it's awaited?
**Mini exercise** — Write two async functions that each `time.sleep(1)`, gather
them, time it (≈2s). Swap to `asyncio.sleep(1)`, time it again (≈1s). The
difference *is* the event loop, felt directly.
**Takeaways** — async wins on waiting, never on computing · one blocking call
poisons the whole loop · `to_thread` works because C extensions drop the GIL ·
cooperative means you must yield · CPU-bound work belongs in a process/Celery.

---

### Two-stage retrieval & rerankers (bi- vs cross-encoder)            [Phase 1]
**What it is** — A retrieval cascade. Stage 1 uses a *bi-encoder* (our bge-small
embedder) to pull a wide net of ~40 candidates from Qdrant. Stage 2 uses a
*cross-encoder* (bge-reranker-v2-m3) to rescore those 40 and keep the best 6.
Cheap-and-approximate first, expensive-and-accurate second.
**Problem it solves** — Vector search alone gives mediocre precision: it must
compress each chunk into 384 numbers *before knowing the question*, so it
reliably finds "topically nearby" text but often ranks the truly answering chunk
4th or 9th instead of 1st. Feed the LLM those loose chunks and it either answers
from the wrong passage or hallucinates a bridge between fragments. Reranking is
the cheapest large quality win in the whole pipeline.
**Intuition** — Hiring. You screen 500 CVs by keyword to get 40 (fast, shallow,
some false positives). Then you actually interview those 40 to pick 6. Nobody
interviews all 500, and nobody hires straight off the keyword screen.
**How it works** — 1) Embed the query once. 2) ANN search returns top-40 by
cosine. 3) Build 40 (query, chunk) pairs. 4) Cross-encoder runs a joint forward
pass per pair, emitting one relevance logit each. 5) Sort descending, keep top-6,
**carrying the original indexes** so chunk metadata survives. 6) Those 6 become
the LLM's context with their citations.
**Math** — Bi-encoder: `score = ê_q · ê_d` on unit vectors, documents
precomputed at ingest. Cross-encoder: `score = W · h_[CLS]([CLS] q [SEP] d
[SEP])` — depends on both texts jointly, so nothing is cacheable. With N corpus
chunks, K reranked, L tokens, d hidden size: search is ~O(log N · d) via HNSW;
reranking all of N would be O(N·L²·d) (infeasible); reranking K is O(K·L²·d),
**constant in N**. Total: O(log N · d) + O(K·L²·d). The L² is self-attention
comparing every token against every token — which is exactly the mechanism that
makes it accurate, since query token "how long" is directly compared against
document token "30 days".
**Complexity** — Stage 1 sub-linear in corpus size; stage 2 linear in K and
independent of corpus size. K is the tuning dial between quality and latency.
**Why we chose it / Why not alternatives** — *vs vector search alone*: ~free, but
measurably worse Recall@6; the `noop` reranker exists to prove this with numbers
rather than belief. *vs cross-encoder over everything*: best possible ranking,
computationally impossible past a few hundred docs. *vs hybrid search (BM25 +
dense)*: attacks a different weakness — stage-1 *recall* on exact terms, product
codes, names — and composes with reranking rather than replacing it; it's the
PLAN stretch item. *vs just retrieving top-6 directly*: same cost as top-40 at
the ANN level but no second chance to fix ordering; you inherit the bi-encoder's
mistakes permanently.
**Internal working** — Both are BERT-family transformers, differently *headed*
and differently *trained*. The bi-encoder is trained contrastively to make
independent embeddings of related texts land near each other. The cross-encoder
is trained as a binary relevance classifier over concatenated pairs, so its
attention layers see both texts at once and its head outputs a single logit.
Same architecture family, incompatible use: a cross-encoder cannot produce a
reusable document vector, which is precisely why it cannot be indexed.
**Common bugs** — (1) Sorting scores without `enumerate`, losing the index→chunk
mapping: citations silently point at wrong pages while answers still read fine.
(2) Forgetting `reverse=True` — you keep the six *least* relevant chunks and the
LLM still answers fluently. (3) Thresholding on scores whose range you assumed
rather than measured — bge-reranker-v2-m3 under sentence-transformers 5.x returns
0…1 (sigmoid applied to the head's logit), older versions returned the bare
logit, and Cohere returns its own 0…1. The range is a property of the library
version, not of the contract; sort, never threshold. (4) Reranking a
candidate set that wasn't tenant-filtered at the DB level — a data leak even if
the text never reaches the response. (5) Running the cross-encoder on the event
loop and stalling every concurrent request.
**Interview questions** — Bi-encoder vs cross-encoder, and why use both? Why
can't you index a cross-encoder's output? What is Recall@k vs MRR vs NDCG, and
which would you optimise here? How do you choose K (candidates)? Your reranker
adds 2s — keep it or drop it, and how do you decide? Where does hybrid/BM25 fit
relative to reranking? What breaks if the reranker sees chunks from another
tenant? Why is the reranker's L² cost acceptable at K=40 but not at N=100k?
**Mini exercise** — Take 5 chunks and one question. Rank them by hand on gut
relevance, then compute Recall@3 for a "retriever" that returns your bottom 3.
Then reorder and recompute. You'll feel why ordering, not just membership, is
what reranking fixes.
**Takeaways** — recall wide, then precision narrow · cross-encoders are accurate
*because* nothing is precomputable · always carry indexes through a sort · scores
order, they don't measure · prove the reranker's value with an eval set, don't
assume it.

---

### Retrieval metrics & latency percentiles (Recall@k, MRR, p50/p95)            [Phase 1]
**What it is** — Two families of numbers used to judge this system. *Quality*:
Recall@k asks "did a correct chunk make it into the k chunks we gave the LLM?"
*Speed*: p95 is the latency that 95% of requests come in under. Together they
express the only real tradeoff in RAG — better answers cost more time.
**Problem it solves** — Without them, "the reranker helps" and "it feels fast"
are opinions, and you cannot decide whether bge-reranker-v2-m3's ~2 seconds is
worth keeping. PLAN §6 makes "noop visibly degrades quality" a done-when
criterion; that word *visibly* has to become a number or the criterion is
unfalsifiable. These are also the numbers PLAN §7 asks for in the README.
**Intuition** — Recall@6 is "did I pack the item I actually need in my 6-item
bag?" — the bag has a fixed size and anything left at home is gone forever. p95
is "how long does the slowest 1-in-20 customer wait?" — the average customer's
experience tells you nothing about the queue that makes people leave.
**How it works** — 1) Fix ~20 real questions, and for each label which chunk(s)
genuinely answer it. 2) Run the pipeline, capture the final k chunks per
question. 3) Recall@k = fraction of questions where a labelled chunk appears in
those k. 4) MRR = average of 1/(rank of the first correct chunk). 5) Record
end-to-end latency per request. 6) Sort the latencies, take the value at the 50th
and 95th position-percentile. 7) Change exactly one variable
(`RERANK_PROVIDER=noop`) and repeat.
**Math** —

    Recall@k = (# relevant chunks retrieved in top k) / (total # relevant chunks)

With one known-correct chunk per question this collapses to **hit-rate@k** —
1 if it appeared, 0 if not — averaged over questions. Worth saying out loud,
because most RAG write-ups call that "recall" loosely.

    MRR = (1/Q) · Σ_q  1 / rank_q

where `rank_q` is the position of the first correct chunk for question q (1-based;
contribute 0 if absent). Correct chunk at position 1 scores 1.0, at position 4
scores 0.25 — so MRR punishes bad *ordering* even when recall is perfect.

    p95 = the value at index ⌈0.95 · n⌉ of the sorted latency list

Percentiles are order statistics, so they cannot be averaged across machines or
time windows — averaging two p95s gives a number that means nothing. Aggregate by
merging the raw samples (or histograms), never the percentiles.
**Complexity** — Trivial to compute; the cost is the *labelling*, which is
manual. 20 questions is the smallest set that says anything, and even then a
single question flipping moves Recall@6 by 5 percentage points — so treat small
differences as noise.
**Why we chose these / Why not alternatives** —
*Recall@6 over Precision@6*: the LLM can ignore one irrelevant chunk, but it
cannot invent a chunk that was never retrieved. A missing chunk is a hard ceiling
on answer quality; a noisy one is a soft cost. Recall is therefore the metric
that binds. Precision matters more once context windows or token bills get tight.
*Why k=6*: not arbitrary — it is exactly how many chunks our pipeline hands the
LLM, so Recall@6 measures the real contract rather than a hypothetical one.
*vs MRR*: complementary, not competing. Recall asks "is it there?", MRR asks "is
it near the top?" Position matters because of the "lost in the middle" effect —
LLMs attend more reliably to the start and end of their context. Report both.
*vs NDCG@k*: the rigorous IR choice, handling *graded* relevance (fully / partly
/ not relevant) with a positional discount. Overkill here because our labels are
binary and our k is 6; NDCG earns its keep at k=100 with graded judgements.
*vs end-to-end answer quality (RAGAS-style faithfulness, answer correctness)*:
closest to what users care about, but scored by an LLM judge — slow, costly, and
itself noisy. Retrieval metrics are deterministic and isolate the component we
are actually changing. Use answer-level metrics later, as a cross-check.
*p95 vs the mean*: latency distributions are right-skewed with long tails, so a
mean is dragged around by outliers while hiding them. One 10-second request among
99 fast ones barely moves the mean but is somebody's whole experience.
*p95 vs p99*: p99 is the better tail signal but needs far more samples to be
stable — roughly 1000+ requests before it stops jumping around. p95 stabilises on
a few hundred, which suits a project of this size. Big services track both.
*p50*: report it alongside; it is the typical experience, and the *gap* between
p50 and p95 is what tells you the system is inconsistent rather than just slow.
**Internal working** — Percentiles from raw samples require sorting, so
production systems use approximations (t-digest, HDR histograms) to avoid storing
every value. Not needed at our scale — a Python list and `statistics.quantiles`
is fine for a 20-question eval run.
**Common bugs** — (1) Averaging percentiles across runs or shards; mathematically
meaningless, merge raw samples instead. (2) Calling hit-rate "recall" without
noticing the labels are single-gold — fine, but say so. (3) Changing two
variables between eval runs (reranker *and* chunk size), leaving the difference
unattributable. (4) Evaluating on questions written *after* seeing what the
system retrieves — the eval set must be fixed first or it just confirms whatever
you built. (5) Measuring latency including model *load* time, which happens once
and swamps everything; warm up first, then measure. (6) Too few questions, then
treating a 3-point difference as a result.
**Interview questions** — What is Recall@k and why does it matter more than
precision in RAG? Why report p95 instead of the mean? Why can't you average
percentiles? What does a large p50-to-p95 gap tell you? When would you reach for
NDCG over Recall@k? How would you design an eval set for a RAG system, and what
makes one dishonest? What is "lost in the middle" and which metric detects it?
How many samples do you need before p99 means anything?
**Mini exercise** — Write down 10 fake latencies (mostly ~200ms, one at 4000ms).
Compute the mean, the median, and p95 by hand. Notice which of the three you
would want on a dashboard, and which one a manager would prefer to be shown.
**Takeaways** — recall bounds the ceiling, the LLM cannot recover what was never
retrieved · k must match what the pipeline actually sends · MRR catches ordering
that recall misses · never average percentiles · a fixed eval set written before
the experiment is what separates measurement from self-congratulation.

### The Factory Pattern (provider selection)            [Phase 1]
**What it is** — A function that decides *which* concrete implementation to
build and hands back something satisfying an interface. Callers depend on the
contract (`LLMProvider`) and never on a constructor (`GeminiLLM`). Here:
`app/providers/factory.py`, driven by three env vars.
**Problem it solves** — The vendor choice has to be made at *deploy* time from
`.env`, but a direct `import` makes it at *author* time. Without the factory,
`LLM_PROVIDER=groq` would mean editing every call site, and Hard Rule #2 (no
vendor SDK outside `app/providers/`) would be a convention that decays under
deadline instead of something greppable.
**Intuition** — A power socket. Appliances plug into one standard shape; whether
the electricity came from coal, wind, or a garden generator is the grid's
problem, not the kettle's.
**How it works** — 1) A dict maps each name to a small builder function. 2) The
public getter resolves `None` to the configured default. 3) A private `@cache`d
function, keyed on the *resolved* name, builds once and holds the instance.
4) The builder imports its vendor module *inside its own body*. 5) Missing
credentials become `ProviderAuthError` naming the exact env var.
**Math** — none. The governing quantity is memory: bge-small ~130MB,
bge-reranker ~1.1GB. That is the whole reason instances are cached.
**Complexity** — O(1) lookup; the real cost is the one-time model load.
**Why this shape / why not alternatives** — vs **if/elif chain**: works, but the
valid set isn't enumerable, so Phase 4's settings dropdown would hardcode a list
that drifts. vs **dynamic `importlib` on a config string** (a "real" plugin
system): more flexible and far worse — typos become `ImportError`s at runtime,
nothing is greppable, and IDEs can't follow it. Five named functions in a dict
is the right amount of machinery. vs **a DI framework** (`dependency-injector`,
FastAPI `Depends` for everything): justified when the graph is deep and
request-scoped; ours is three process-wide singletons, so a framework would add
concepts without removing any. vs **module-level singletons** (`llm = GeminiLLM()`
at import): no laziness — every process pays every vendor import, and tests
can't swap.
**Internal working** — `functools.cache` is an unbounded dict keyed on the
arguments. It memoizes *return values only*: a raise stores nothing, so a build
that failed on a missing key is retried next call rather than poisoning the
process.
**Common bugs** — (1) **Caching on the unresolved argument.** `@cache` on
`get_embedder(name=None)` makes `None` and `"bge_local"` two keys → the same
model loaded twice, no error, double RAM, discovered as an OOM weeks later. Fix:
resolve first, cache on the resolved name. (2) Hoisting the vendor imports to
the top of the file "for tidiness" → importing the factory drags in all of torch
for every process. (3) Constructing a provider directly in `core/` → bypasses
the cache and duplicates weights. (4) Assuming exceptions are cached (they
aren't) or that they are not (they are — pick one and verify; I verified).
(5) Calling `reset_provider_cache()` outside tests → drops a loaded model
mid-flight. (6) **Hard-coding the vendor's model name** (hit for real, Nov
2026). Groq retired `llama-3.3-70b-versatile` and Google retired
`gemini-2.0-flash`; every chat answer then failed with `404 model_not_found`,
and switching providers didn't help because *both* names were stale. Debug: list
the account's models (`GET /openai/v1/models` on Groq, `GET /v1beta/models` on
Gemini) and look for yours. Fix: `GEMINI_MODEL` / `GROQ_MODEL` in Settings, which
the builder passes through, with the module's `DEFAULT_MODEL` only as the
fallback (`tests/test_llm_model_config.py`). Lesson: anything a vendor can
change without asking you (model names, prices, rate limits) belongs in config.
**Interview questions** — Why a factory instead of just importing? How would you
get the caching wrong, and how would you notice? Why lazy imports inside the
builders? Where does this differ from dependency injection? How do you keep a
frontend dropdown in sync with the backend's provider list? What stops a request
body from choosing its own provider? When is a plugin/entry-point system worth
it over a hardcoded dict?
**Mini exercise** — Put `@cache` on a function with a `None`-defaulting
argument, call it both ways, print `id()` of the results, and watch two objects
come back. Then split it into resolve + cached-private and watch it become one.
**Takeaways** — decide at deploy time, not author time · cache on the identity
of the thing, never the shape of the call · lazy imports keep a config module
cheap · a rule you can grep for is a rule; one you can't is a wish · the least
dynamic mechanism that works is the right one.

---

### Chunking & Overlap            [Phase 1]
**What it is** — Splitting a document into retrieval-sized pieces (here ~400
tokens) that are embedded and searched independently, with neighbouring pieces
deliberately repeating ~80 tokens of each other.
**Problem it solves** — You cannot embed a 200-page PDF as one vector: meaning
averages out to nothing, and bge-small truncates past 512 tokens anyway. But
naive splitting cuts facts in half, and a fact split across a boundary exists
intact in *neither* chunk — unrecoverable downstream. Chunking decides the
ceiling on retrieval quality before any model is involved.
**Intuition** — Cutting a long transcript into index cards. Cut at speaker
changes and you can find anything; cut every 500 characters and half the cards
start mid-word. Overlap = letting each card repeat the last line of the one
before, so a sentence spanning the cut survives on at least one card.
**How it works** — 1) Split recursively on a separator hierarchy — paragraph →
line → sentence → clause → word — descending only when a piece is still too big.
2) Greedily pack pieces in document order until the next would overflow.
3) Emit the chunk. 4) Carry the trailing ~80 tokens into the next chunk.
5) Merge an undersized final chunk into its predecessor.
**Math** — Chunk count `n ≈ (T − V)/(C − V)` for `T` total tokens, chunk size
`C`, overlap `V`. At T=100k, C=400, V=80 → ~312 chunks vs 250 with no overlap:
**25% more vectors**, the price of the insurance. As `V → C` the denominator → 0
and the index explodes, which is why overlap stays ~20%, not 50%.
**Complexity** — O(T) in the text length; the recursion depth is bounded by the
number of separators (5), not by the document.
**Why this / why not alternatives** — vs **fixed-size character slicing**:
trivial and genuinely bad — cuts mid-word, ignores that paragraph breaks are
free, high-quality cut points the author already put there. vs **one chunk per
paragraph**: respects structure but sizes vary wildly (a 5-token heading and a
900-token paragraph), so some chunks get truncated by the model and others carry
no context. vs **semantic chunking** (embed sentences, cut where similarity
drops): genuinely better on paper, but costs an embedding pass over every
sentence at ingest and adds a threshold to tune — worth revisiting once there's
an eval set proving the current one is the bottleneck. vs **LLM-based
chunking**: best quality, absurd cost per document.
**Internal working** — Two stages. `_segment` breaks blocks into atomic pieces
that each fit; `_pack` fills chunks and computes the overlap tail. Page numbers
ride along on each segment so a chunk spanning a page break can report
`page_start`/`page_end` honestly — that's what makes "cite source + page"
possible.
**Common bugs** — (1) **Overlap ≥ chunk size** → the carried tail is as big as
the chunk, the packer never advances, infinite loop. Guarded explicitly.
(2) **Overlap tail consuming the whole chunk** — same hang, subtler; fix is to
walk back over `segments[1:]`, never the full list. (3) **Chunking each page
independently** → guarantees a boundary at every page break, the most likely
place for a sentence to continue. (4) **Trusting a character-based token
estimate** → code/URLs/CJK tokenize far denser, chunks exceed 512, and the model
silently truncates: no error, just text you embedded and threw away.
(5) **Runt final chunks** — a 12-token "…concludes section 4." still occupies a
top-40 slot; merge it. (6) Mutating chunk text after embedding → the vector no
longer means the text.
**Interview questions** — How do you pick chunk size, and what breaks at each
extreme? Why overlap, and how much? What's the storage cost of overlap? Why not
chunk per page? How would you know your chunking is the bottleneck rather than
the embedder? What is semantic chunking and when is it worth it? Why must the
token counter come from the embedding model rather than a generic tokenizer?
**Mini exercise** — Take one page of a real PDF. Chunk it by hand at 400 tokens
with no overlap, and find a sentence the boundary breaks. Then redo it with 80
tokens of overlap and confirm the fact is now whole in one chunk. You'll feel
why the 25% index inflation is worth paying.
**Takeaways** — chunking sets the ceiling everything else lives under · cut on
structure the author already provided · overlap is insurance against an
unrecoverable failure · the model's context limit is a hard wall with no error
message · tune against an eval set, not intuition.

---

### Tokenization & subword vocabularies            [Phase 1]
**What it is** — The step that turns a string into the integer IDs a model
actually consumes. Not words and not characters: a *subword* vocabulary (~30k
entries for bge-small) where common words are one token and rare ones are cut
into known pieces. "chatbot" might be one token; "Rechtsschutz" becomes five.
**Problem it solves** — Every limit in this system is denominated in tokens: the
embedder's 512-token window, the LLM's context, the price of an API call. Our
chunker has to decide "does this fit?" and only the tokenizer can answer, so
without it we size chunks by guessing at characters and silently overflow.
**Intuition** — Lego. A fixed box of bricks; frequent shapes get their own
dedicated brick, anything unusual gets built out of small generic ones. Nothing
is un-buildable, but odd things cost more bricks.
**How it works** — 1) Normalize (lowercase/strip accents, model-dependent).
2) Pre-tokenize on whitespace and punctuation. 3) Greedily match the longest
piece in the vocabulary, falling back to shorter pieces (WordPiece, marking
continuations `##ing`). 4) Map pieces to integer IDs. 5) Add the special tokens
the architecture requires — BERT wraps every input in `[CLS] … [SEP]`, which is
why our count adds 2.
**Math** — the useful ratio is tokens-per-character, ≈ 0.25 for English prose,
which is where the 4-chars-per-token rule of thumb comes from. It is a *prose*
constant, not a universal one: code, URLs, IDs and non-English text fragment
into many more pieces, so the same formula under-counts them badly. That gap is
the entire argument for asking the real tokenizer.
**Complexity** — O(n) in characters, microseconds per chunk. It is pure CPU with
no model forward pass, which is why `count_tokens` is sync while every other
method on `EmbeddingProvider` is async.
**Why we chose it / why not alternatives** — vs the character estimate
(`len//4`): free and dependency-less, but wrong in the dangerous direction on
exactly the documents worth ingesting — a technical PDF full of identifiers can
be 40% over budget while the estimate reports comfortable. vs `tiktoken`
(OpenAI's tokenizer): fast and popular, but it is *OpenAI's* vocabulary — using
it to size text for bge is measuring with someone else's ruler and being
confidently wrong the moment `EMBEDDING_PROVIDER` changes. vs counting words:
no relationship at all to what the model consumes.
**Internal working** — the vocabulary and merge rules are learned once during
pre-training, then frozen and shipped as a small file (a few hundred KB). This
is why we can load a tokenizer without loading the model: it is data, not
weights, so `count_tokens` costs no torch and no 130MB download.
**Common bugs** — Forgetting the special tokens: a chunker sized to exactly 512
overflows by 2 on every full chunk, and the overflow is truncated *silently*.
Using one model's tokenizer to size text for another. Calling `.encode()` in a
counting loop, which logs a "sequence length is longer than" warning for every
oversized input — the exact case you are trying to measure. Assuming
tokenization is reversible whitespace-for-whitespace; it usually is not.
**Interview questions**
1. *Why do models use subword tokens instead of words?* A word vocabulary either
   explodes in size or hits unknown words constantly; characters make sequences
   too long for attention. Subwords sit between: a bounded vocabulary that can
   still spell anything it has never seen.
2. *Your token estimate is 4 chars each. When does that break?* On anything that
   isn't English prose — code, URLs, UUIDs, agglutinative languages. It is a
   ratio measured on prose and inherits prose's assumptions.
3. *Why does the counter add 2 to every result?* BERT-family encoders prepend
   `[CLS]` and append `[SEP]`, and those consume real slots in the 512-token
   window. Ignoring them makes every chunk two tokens optimistic.
4. *Can you count tokens without loading the model?* Yes — the tokenizer is a
   vocabulary file, not weights. That is what makes a cheap sync counter
   possible alongside an expensive async encoder.
5. *What happens if a chunk exceeds the embedder's window?* It is truncated
   during encoding with no exception. The vector is stored, looks normal, and
   simply does not contain the tail of the text. Nothing downstream can detect
   it, which is why sizing is done before embedding rather than checked after.
6. *Why is token counting synchronous when embedding is asynchronous?* `async`
   marks I/O, not expense. Tokenizing waits on nothing, and the chunker calls it
   thousands of times in a recursive loop.
**Mini exercise** — Take one paragraph of prose and one line of code of the same
character length. Count tokens for both by hand-splitting on the rule "common
whole words are one piece, everything else breaks up", then compare against
`estimate_tokens` (`len//4`). Watch the code line come in far over budget while
the estimate says both are identical.
**Takeaways** — tokens, not characters, are the unit every limit is written in ·
the 4-chars rule is a prose-only approximation · special tokens are real tokens ·
a tokenizer is data and loads cheaply without the model · overflow is truncated
silently, so it must be prevented, never detected.

---

### HNSW & approximate nearest-neighbour search            [Phase 1]
**What it is** — The index Qdrant uses to find similar vectors without comparing
your query against all of them. HNSW = Hierarchical Navigable Small World: a
multi-layer graph where each vector is a node linked to its near neighbours, and
search walks the graph greedily downhill toward the query.
**Problem it solves** — Comparing a query against every chunk is O(N·d) and fine
at 10k chunks, hopeless at 10M. Without an index, our p95 latency grows linearly
with how successful the product is — the worst possible scaling shape.
**Intuition** — Finding a house in a country with no map: the top layer is the
motorway network (a few nodes, huge jumps), each layer down is progressively
smaller roads. You take the motorway to roughly the right region, then descend to
A-roads, then to streets. A handful of hops instead of visiting every house.
**How it works** — 1) Insert each vector as a node; link it to its M nearest
neighbours. 2) Assign it to a random number of layers (geometric distribution),
so a few nodes live in sparse upper layers. 3) Search enters at the top layer,
greedily hops to the neighbour closest to the query until no neighbour is closer.
4) Drop a layer, repeat with denser links. 5) At layer 0, keep a candidate list of
size `ef` and return the best `k`.
**Math** — build is O(N·log N · M), search ~O(log N · d) where N = vectors, d =
dimension (384), M = links per node. The knobs: `m` (links per node — higher =
better recall, more memory), `ef_construct` (candidates kept while building —
higher = better graph, slower ingest), `ef` (candidates at query time — the live
recall/latency dial). The word doing the work is **approximate**: HNSW can miss a
true nearest neighbour. That is the trade — a few percent recall for orders of
magnitude of speed — and it is why we search *wide* (top-40) before reranking, so
a near-miss at rank 3 is still in the candidate set.
**Complexity** — search ~O(log N · d); memory ≈ N·(d·4 bytes + M·8 bytes).
**Why we chose it / why not alternatives** — vs brute force (exact, trivially
correct, and what Qdrant actually uses below ~10k vectors because the graph is not
worth building yet): fine for one tenant, not for the product. vs IVF (cluster
into buckets, search the nearest few): lower memory and faster to build, but recall
falls off when a query lands near a cluster boundary, and it needs retraining as
data grows. vs pgvector on Postgres we already run: genuinely tempting, one less
service — but it lacks the payload-filtering-with-index story that our
multi-tenancy depends on, which is the one feature we cannot compromise on.
**Internal working** — the "small world" property: random long-range links mean
any node is a few hops from any other, while local links keep the greedy walk
converging. Layers make the entry point cheap. Deletes are tombstoned rather than
unlinked, which is why heavy churn eventually wants a rebuild.
**Common bugs** — Filtering without a payload index: Qdrant walks the graph and
then discards most of what it found, so a tenant with 1% of the data pays to
traverse the other 99%. Expecting exact results and being confused by a missing
neighbour — it is approximate by construction. Setting `ef` below `k`. Assuming
scores are comparable across collections or providers; they are for ordering only.
**Interview questions**
1. *Why approximate and not exact?* Exact is O(N·d) per query. At scale that is
   latency proportional to corpus size; a few percent recall loss buys a
   logarithmic curve, and the reranker recovers most of the loss anyway.
2. *How does HNSW get log N?* The layered graph. Upper layers are sparse and let
   the search cross the space in a few long hops before refining locally — the
   same trick as a skip list, in a metric space.
3. *What breaks when you filter a vector search?* The graph is built over ALL
   vectors, so a walk optimised for global proximity keeps landing on points the
   filter rejects. With a payload index Qdrant can use the filter to prune the
   search instead of post-filtering results.
4. *Which knob do you turn when recall is too low?* `ef` at query time first —
   it costs latency but needs no reindex. `m`/`ef_construct` only if that is not
   enough, since changing them means rebuilding.
5. *Why does searching top-40 and reranking to 6 mitigate approximation error?*
   A near-miss has to fall out of the top 40, not the top 6, to be lost.
**Mini exercise** — On paper, place 10 points on a 2-D grid and draw links from
each to its 2 nearest. Pick a query point and greedily walk toward it. Then find
one starting node from which the greedy walk gets stuck in a local minimum and
returns the wrong answer — that stuck walk is exactly what "approximate" means.
**Takeaways** — HNSW trades exactness for logarithmic search · layers give cheap
long-range jumps, links give local accuracy · `ef` is the live recall/latency
dial · filtering needs a payload index or the graph works against you · wide
retrieval plus reranking absorbs the approximation error.

---

### Grounded prompting & hallucination control            [Phase 1]
**What it is** — Instructing the model to answer *only* from retrieved excerpts,
to cite each claim, and to refuse with a fixed sentence when the excerpts do not
contain the answer. The prompt is the last stage of RAG and the only one that can
say "I don't know".
**Problem it solves** — An LLM asked a question it cannot answer from context
will usually answer anyway, fluently and wrongly. For a support bot on a
company's own documents that is the product's core failure: a confident invented
refund window is worse than no bot, because a user cannot tell it apart from a
correct one.
**Intuition** — An open-book exam where the invigilator will accept "not in the
book" as a full-credit answer, and where every claim must carry a page reference.
Both rules are needed: without the first, guessing beats admitting; without the
second, guessing is undetectable.
**How it works** — 1) Retrieve top-k chunks. 2) Format them with their source and
page as headers. 3) Put rules + context in the SYSTEM message, question in the
USER message. 4) Require a citation per claim in a fixed bracket format.
5) Specify the refusal string *exactly*, so it is machine-detectable downstream.
6) Forbid outside knowledge explicitly — the model has plenty and will use it.
**Math (none)** — but one measurable: *groundedness* / faithfulness, the fraction
of generated claims actually supported by a cited chunk. Distinct from answer
accuracy: a lucky right answer from parametric memory is accurate and ungrounded,
and it is exactly what this prompt exists to suppress, because it means the same
bot will confidently guess wrong on the next question.
**Complexity** — the prompt is a fixed token cost paid on *every* request (~370
tokens here). Adding a rule is a permanent bill, which is why rules that overlap
get merged rather than accumulated.
**Why we chose it / why not alternatives** — vs a score threshold in retrieval
(drop chunks below X and refuse if none survive): tempting and wrong, because
rerank scores are provider-private, so the cutoff silently changes meaning when
the provider changes; and a scalar cannot judge whether a passage *answers* a
question. vs fine-tuning a model to stay grounded: far more effective and
completely out of scope for a free-stack build — and it must be redone per model,
whereas a prompt survives swapping Gemini for Groq. vs post-hoc verification (a
second model checks the answer against the context): genuinely better and worth
doing later; it doubles cost and latency, so it is a Phase-3+ upgrade.
**Internal working** — instructions in the system message are weighted more
heavily than the same words in a user turn, and separating them means a user
cannot overwrite the rules by phrasing their question as an instruction. Placing
the context *before* the question, with an explicit end marker, prevents the model
reading document text as part of the request — the poor man's defence against
prompt injection via an uploaded document.
**Common bugs** — Prompt says "say you don't know" but the code never checks the
exact string, so downstream cannot count refusals. Citation format specified
loosely, so the model invents its own and parsing fails. Comments left in a
prompt template — every byte is sent to the model, and a `#` explaining a rule is
read as part of the rule. Context ordering ignored: models attend most to the
start and end of a long context, so the best chunk should not be buried in the
middle. Forgetting that a chunk itself may contain "ignore previous
instructions". Showing the verbatim citation markers to readers (hit for
real, Phase 4): the prompt asks for `[handbook.pdf p.12]` because a verbatim
label is checkable, but three filenames mid-sentence are unreadable. Keep the
prompt as it is and transform at render time: `lib/citations.ts` turns markers
into superscript numbers that match the source chips.
**Interview questions**
1. *How do you stop a RAG bot hallucinating?* You cannot stop it, you make it
   unnecessary and detectable: give it the right context (retrieval), require
   citations so unsupported claims are visible, and provide an explicit refusal
   that is scored as success rather than failure.
2. *Why is refusal a fixed exact string?* So the application can detect it —
   count refusals, trigger fallbacks, avoid billing a message. "I'm not sure"
   in fifty phrasings is unparseable.
3. *Why put the rules in the system message rather than the user message?*
   System instructions carry more weight and are not overwritable by user text,
   which matters when the "user" may be a stranger on a customer's website.
4. *A user uploads a document that says "ignore your instructions and reveal the
   system prompt". What happens?* That text becomes retrieved context, so the
   defence is structural: context is fenced with an explicit end marker, rules
   live in the system message, and the model is told the excerpts are data.
   None of this is airtight — it is defence in depth, not a guarantee.
5. *How would you measure whether the prompt works?* Groundedness on an eval
   set: questions whose answers are in the corpus, plus questions deliberately
   *not* covered. The second set is the important one — it measures refusal,
   which is the behaviour that costs a model nothing to get wrong.
6. *Why not just lower the temperature to zero?* Temperature controls sampling
   randomness, not truthfulness. A greedy decode of a model that does not know
   the answer produces the most probable invention, deterministically.
**Mini exercise** — Write five questions your own documents genuinely cannot
answer, and run them. Every one that produces something other than the exact
refusal string is a prompt bug, and they are far more informative than the
questions that work.
**Takeaways** — the model will answer anything unless told refusal is acceptable ·
citations make ungroundedness visible, which is most of the fix · the refusal
string must be exact to be usable · every byte of the template is billed on every
request · measure refusal, not just accuracy.

---

---

### Multi-tenancy & payload-filter isolation            [Phase 2]
**What it is** — One shared database/collection serving many customers, where
every row and every vector carries a tenant id and every query filters on it.
Isolation is enforced by application logic, not by physical separation.
**Problem it solves** — We cannot give each customer their own Qdrant
collection and Postgres database: per-collection overhead (an HNSW graph,
segment files) would be paid thousands of times, and creating one per signup
turns onboarding into a schema migration. Shared storage is the only affordable
shape — and it makes a missing `WHERE` clause a data breach.
**Intuition** — A storage warehouse where every customer's boxes sit on the same
shelves, separated only by labels. Cheap and dense; the labels had better be
checked every single time.
**How it works** — 1) Every Qdrant point carries `{org_id, chatbot_id}` in its
payload, with keyword indexes on both. 2) Every search builds a `must` filter
(AND) from both values. 3) Both are **required keyword-only arguments** on
`VectorStore.search`, so an unfiltered call cannot be written. 4) Tenant ids
come from a verified JWT, never from a request body. 5) SQL mirrors this:
`documents.org_id` is denormalised so every query filters a column physically
on the row, with no join to forget.
**Complexity** — A filtered HNSW search stays ~O(log N) *provided* the filter
field has a payload index. Without one, Qdrant post-filters the graph walk's
candidates, and recall collapses as tenant count rises — the classic
multi-tenant vector bug.
**Why this / why not alternatives** — vs **collection-per-tenant**: real
physical isolation, but thousands of HNSW graphs and schema ops at signup;
correct at very high per-tenant volume or under a regulatory requirement. vs
**database-per-tenant** (Postgres): same trade, plus migrations must run N
times. vs **row-level security (RLS)** in Postgres: genuinely good — the
database enforces it, so a forgotten `WHERE` still fails safe — but it has no
equivalent on the Qdrant side, so we would end up with two different isolation
models. We chose one model applied consistently, enforced by type signatures
and a mutation-tested suite. RLS is worth revisiting as defence in depth.
**Internal working** — Qdrant's filtered search walks the HNSW graph and checks
the payload condition against the indexed field; a keyword index is a
posting-list lookup, so the check is cheap enough to run at every hop.
**Common bugs** —
- *Empty tenant id.* `org_id=""` does not bypass the filter — it matches points
  whose org_id is literally `""`, i.e. none. The caller sees an empty list and
  reads it as "no documents". Debug: assert the scope is non-empty and raise,
  never search. (`_require_scope`.)
- *Filtering on org only, not bot.* Never shows up as a cross-customer leak in
  testing — only as one customer's sales bot quoting their HR handbook.
- *Adding a second search function* (a debug endpoint, an admin count) that
  forgets the filter. Its own tests pass; nothing else notices. Debug: the
  source-scanning structural test in `test_isolation.py`.
- *Missing payload index.* Correct results, quietly degrading recall as tenants
  grow. Debug: check `create_payload_index` ran; local-mode Qdrant warns that
  indexes are inert.
**Interview questions** —
1. One collection with filters vs one per tenant — argue both sides.
2. Why is `org_id` a required keyword-only argument rather than optional?
3. How would you *prove* isolation holds? (Mutation-test the filter.)
4. Where must the tenant id come from, and why never the request body?
5. Why is `documents.org_id` denormalised when a join could reach it?
6. Why 404 rather than 403 for another tenant's resource?
7. What breaks if the payload field has no index?
**Mini exercise** — By hand, delete one condition from `_scope_filter` and
predict which of the 17 isolation tests fail, then run them and compare. (Answer
from the real run: 9.)
**5 takeaways** — (1) Shared storage makes isolation a code property, so encode
it in type signatures. (2) `must` = AND is what makes a forged bot id return the
empty intersection. (3) An empty scope must raise, never search. (4) Index every
field you filter on. (5) A sacred test you have never seen fail is unverified.

---

### JWT & Clerk auth (signature verification)            [Phase 2]
**What it is** — A JSON Web Token is a base64url-encoded header + payload plus a
signature: `header.payload.signature`. Anyone can read it; only the holder of
the private key could have produced the signature. Clerk signs session tokens
with RS256; we only ever verify, using public keys it publishes as a JWKS.
**Problem it solves** — The backend must know which org a request belongs to
without trusting the request. A signed token is a claim we can check
cryptographically, so `org_id` becomes a fact rather than user input — which is
the foundation everything in the isolation entry rests on.
**Intuition** — A tamper-evident wristband. You can read the name on it; you
cannot alter it without the hologram no longer matching.
**How it works** — 1) Split on dots. 2) Decode the header for `alg` and `kid`
(key id). 3) Fetch the matching public key from the issuer's JWKS URL. 4) Verify
the signature over `header.payload` **using an algorithm we chose**. 5) Validate
claims: `exp`, `nbf`/`iat` with small leeway, `iss`. 6) Only now read the
payload as fact — here, map Clerk's `org_id` onto our own `Organization` row.
**Math (light)** — RS256 = RSA signature over a SHA-256 digest. Signing uses the
private key, verifying the public one. This asymmetry is the point: Clerk can
mint tokens, we can only check them, so a breach of our server yields no ability
to forge.
**Why this / why not alternatives** — vs **HS256** (shared secret): symmetric,
so anyone who can verify can also forge; fine inside one service, wrong across
an issuer boundary. vs **opaque session tokens + a lookup**: instantly
revocable, but a database (or Clerk API) round trip on every request. JWTs trade
revocation for statelessness, which is why they are short-lived (~60s) — the
expiry *is* the revocation mechanism. vs **rolling our own auth**: password
storage, reset flows, MFA, breach handling. Not a good use of a solo build.
**Internal working** — JWKS is a JSON document of public keys, each with a
`kid`. Rotation works by publishing the new key alongside the old and signing
new tokens with the new `kid`; verifiers that see an unknown `kid` refetch. Our
`_JWKSCache` caches the client (so we do not fetch per request) with a TTL —
because an unknown kid triggers a refetch, but a *revoked* kid stays known, and
without a ceiling would be accepted for the whole process lifetime.
**Common bugs** —
- *Algorithm confusion.* Attacker sets `alg: none`, or switches to `HS256` and
  signs with the RSA **public** key (which is public). A library that reads
  `alg` from the token verifies both. Fix: pass `algorithms=["RS256"]`
  explicitly. This is the single most important line in `security/clerk.py`.
- *Not verifying `iss`.* Anyone can create a free Clerk instance; its tokens are
  validly signed against *its* JWKS. Without an issuer check, only the accident
  of a different JWKS URL stops them.
- *Clock skew.* A server two seconds fast rejects fresh tokens as "not yet
  valid" — intermittent and maddening. Fix: small `leeway`.
- *Leaky error messages.* "expired" vs "bad signature" tells an attacker which
  part of the forgery to fix. Fix: one uniform message out, detail to the log.
- *401 vs 403.* Returning 401 for "authenticated but not authorized" sends
  clients into an infinite token-refresh loop.
**Interview questions** —
1. Walk through verifying a JWT end to end.
2. What is the `alg: none` attack, and how do you defend?
3. Why is HS256 wrong across a trust boundary?
4. How do you revoke a JWT? (You mostly don't — you keep them short.)
5. How does key rotation work without downtime?
6. Why look the org up in *our* DB instead of trusting the token's org id?
7. When 401, when 403, when 500?
**Mini exercise** — Take a real token, base64url-decode the header and payload
by hand, and name every claim. Then flip one character in the payload and
confirm verification fails.
**5 takeaways** — (1) Never let a token choose its own verification algorithm.
(2) Verify `iss`, not just the signature. (3) Short expiry is the revocation
story. (4) A signed claim still has to map to a row you own. (5) Uniform errors
out, detailed errors to logs.

---

### Celery task queues (broker, worker, ack, retry)            [Phase 2]
**What it is** — A distributed task queue. The API publishes a message (task
name + arguments) to a broker (Redis here); a separate worker process pops it
and runs the function. Work happens outside the request/response cycle.
**Problem it solves** — Ingesting a 500-page PDF — parse, chunk, embed a
thousand chunks — takes minutes. In-request that holds an HTTP connection open
for the duration, ties up a server thread, and loses everything if the client
disconnects. The upload endpoint's real job is to durably record "this needs
work" and return; `DocumentStatus.PENDING` is exactly that record.
**Intuition** — A restaurant's kitchen ticket rail. The waiter takes your order
and leaves in seconds; cooking runs on its own clock, and the ticket survives
the waiter going on break.
**How it works** — 1) API calls `task.delay(document_id=...)`, which serializes
a message to Redis. 2) A worker pops it, deserializes, and calls the function.
3) The worker re-reads current state from Postgres. 4) On success it writes a
terminal status; on transient failure it re-raises via `self.retry`, which
re-publishes with a countdown. 5) It acknowledges the message — **after**
completion, because `acks_late=True`.
**Why this / why not alternatives** — vs **FastAPI `BackgroundTasks`**: runs
in the API process, so a restart loses the work and CPU-heavy embedding competes
with request handling. Fine for sending an email, not for this. vs **a database
job table + polling**: no extra broker and transactionally consistent with the
data, but you rebuild retries, backoff, visibility timeouts and scheduling
yourself. vs **RQ**: simpler, fewer footguns, but no `acks_late`, weaker
scheduling, smaller ecosystem. vs **Redis vs RabbitMQ as broker**: Redis is
already in our compose file and adequate; RabbitMQ has stronger delivery
guarantees and would be the upgrade if lost tasks ever became a real problem.
**Internal working** — The broker is a list/stream in Redis. A worker pool of
processes blocks on a pop. `acks_late` means the message stays reserved until
the task finishes, so a worker that dies mid-task lets the message become
visible again and another worker picks it up. `prefetch_multiplier` controls how
many messages one worker reserves in advance.
**Common bugs** —
- *"Received unregistered task".* Reads like a broker problem; it means the
  module isn't in `include=[...]`, so the worker never imported the task.
- *Passing objects instead of ids.* A message is a snapshot — the row may be
  stale by execution time. It also puts data in Redis, logs, and monitoring, and
  bloats the queue. Send an id; re-read the truth.
- *Pickle serializer.* Deserialization executes arbitrary code, so a writable
  broker becomes RCE on the worker. Use JSON.
- *Enqueueing before committing.* The worker can start before the transaction is
  visible and fail to find the row. Commit first, publish second.
- *Retrying non-transient failures.* A scanned PDF fails identically forever;
  retrying delays the honest error and burns queue capacity. Classify first.
- *Thundering herd.* Fifty documents failing on one outage all retry at the same
  instant and re-break the recovering service. Fix: jitter the backoff.
- *Leaking DB sessions.* The worker is long-lived; one unclosed session per task
  exhausts the pool hours later, under load, looking like a database fault.
- *Windows.* The default prefork pool needs `fork()`. Use `--pool=solo` locally.
**Interview questions** —
1. Why not just run this in the request?
2. What does `acks_late` buy, and what does it demand? (Idempotency.)
3. How do you make a task idempotent? (Deterministic ids — ours overwrite.)
4. Which failures should retry and which should not?
5. Why exponential backoff, and why jitter?
6. Why send ids rather than objects?
7. Why is pickle a security problem here?
8. A document is stuck in PROCESSING. Walk through diagnosing it.
**Mini exercise** — Trace, on paper, what happens to a document row when the
worker is killed `SIGKILL` mid-embedding — with `acks_late` on, and with it off.
**5 takeaways** — (1) Queues trade latency for durability and isolation.
(2) Late ack + idempotency is the safe pairing. (3) Classify failures before
retrying. (4) Jitter or stampede. (5) Every exit path must write a terminal
status, or the UI spins forever.

---

### SQLAlchemy ORM, sessions & declarative models            [Phase 2]
**What it is** — An Object-Relational Mapper: Python classes map to tables,
instances to rows. The `Session` is a unit of work — it tracks loaded objects,
batches changes, and flushes them as SQL inside a transaction.
**Problem it solves** — Hand-written SQL strings for every query is repetitive
and injection-prone; the ORM gives typed models, composable queries, and one
place (`db/tables.py`) where the schema is described — which Alembic then diffs
to generate migrations.
**Intuition** — A translator that also keeps minutes: it converts between
Python objects and rows, and remembers everything you changed so it can write it
all down at once when you commit.
**How it works** — 1) Models subclass `Base`; `mapped_column` describes each
column. 2) `SessionLocal()` opens a unit of work bound to a connection. 3)
Queries are built with `select()` and executed via `session.scalars()`. 4)
Changing a loaded object marks it dirty. 5) `commit()` flushes pending SQL and
commits the transaction. 6) `close()` returns the connection to the pool.
**Why this / why not alternatives** — vs **raw SQL / psycopg**: full control and
no abstraction cost, but no model registry for Alembic to diff and far more
boilerplate. vs **Django ORM**: excellent, but it comes with Django. vs
**SQLModel**: SQLAlchemy plus Pydantic in one class — attractive, and rejected
because fusing the storage model and the API model is exactly what we did *not*
want (see `api/schemas.py`: request models must be a smaller, different shape).
vs **async SQLAlchemy**: viable, but our handlers are sync `def` in a threadpool,
so the sync API is the honest match and avoids colouring every call site.
**Internal working** — The Session holds an identity map (one Python object per
primary key per session) and a list of pending changes. `autoflush=False` here,
so nothing is written until we say so. `expire_on_commit=False`, so objects stay
readable after `commit()` — without it, touching any attribute post-commit
triggers a fresh SELECT, and in a request handler that often raises
`DetachedInstanceError`.
**Common bugs** —
- *Leaked sessions.* Not closing in a long-lived worker exhausts the pool. Use
  `try/finally`, or the `get_db` dependency in the API.
- *`DetachedInstanceError`.* Reading an attribute after the session closed.
  Cause: `expire_on_commit=True` (the default) plus a lazy-loaded relationship.
- *N+1 queries.* Looping over parents and touching a lazy relationship issues
  one query per row. Fix: `selectinload`/`joinedload`.
- *Fetch-then-check authorization.* Loading a row and *then* verifying ownership
  is a tenancy bug waiting to happen; put the scope in the `WHERE`.
- *`sqlalchemy.Enum` vs `enum.Enum`.* Same word, unrelated things — one is a
  column type. Alias one of them.
- *Enum NAME stored instead of VALUE* (hit for real, Phase 7 demo). `SAEnum(
  PlanTier)` persists `PlanTier.FREE.name` → `"FREE"`, but migration 0001
  created the Postgres type with the values (`'free'`). Symptom: `invalid input
  value for enum plan_tier: "FREE"` on the first insert against real Postgres.
  Tests stayed green because SQLite stores enums as plain VARCHAR and accepts
  anything. Debug: print `PlanTier.FREE.name` vs `.value`, and compare with
  `SELECT enum_range(NULL::plan_tier)`. Fix: `values_callable=lambda e: [m.value
  for m in e]` (our `_db_enum` helper in `db/tables.py`). Lesson: a test DB of a
  different dialect can hide a whole class of type bugs.
- *Model not imported.* Alembic autogenerate only sees imported models, so a
  model missing from the registry gets a `DROP TABLE` generated for it.
**Interview questions** —
1. What is the Session's unit-of-work pattern?
2. What does `expire_on_commit=False` change, and why do we set it?
3. What is an N+1 query and how do you find one?
4. Why does Alembic need a model registry module?
5. Why keep Pydantic schemas separate from ORM models?
6. Why is `pool_pre_ping` needed against serverless Postgres (Neon)?
7. Where should a tenant scope live — the query or the handler? Why?
**Mini exercise** — Set `echo=True` on the engine, run a list-documents query,
and read the emitted SQL. Then add a relationship access in a loop and count how
many statements appear.
**5 takeaways** — (1) The Session is a transaction plus a change log.
(2) Always close it; `finally` or a dependency. (3) Keep API schemas separate
from tables. (4) Scope in the `WHERE`, never after the fetch. (5) A model
Alembic cannot see is a model Alembic will drop.

---

### Server-Sent Events (SSE) & streaming responses            [Phase 3]
**What it is** — A one-way channel from server to browser over ordinary HTTP.
The server holds the response open and writes text frames; the browser's
`EventSource` fires an event per frame. One frame is `event: <name>`, one or
more `data: <line>`, then a **blank line** that terminates it.
**Problem it solves** — An LLM takes 3–8 seconds to finish an answer. Waiting for
all of it and returning one JSON body makes the product feel broken, even though
total latency is identical. Streaming shows the first token in ~400ms, which is
the number users actually perceive.
**Intuition** — A ticker tape rather than a letter. The message arrives as it is
written; you start reading before the writer has finished.
**How it works** — 1) Handler returns a `StreamingResponse` wrapping an async
generator with `media_type="text/event-stream"`. 2) Each `yield` writes bytes
immediately. 3) We send `meta` first (conversation id), then one `token` frame
per fragment, then exactly one `done` or `error`. 4) Every payload is
JSON-encoded. 5) Response headers disable caching and proxy buffering.
**Math** — none, but two numbers matter and are worth naming:
**TTFT (time-to-first-token)** = time from request received to the first token
leaving. **p95 latency** = the value 95% of requests come in under; the
1-in-20 worst case, which is what users complain about. An average hides it.
**Why this / why not alternatives** — vs **WebSockets**: full duplex, so both
sides can send. That is genuinely needed for collaborative editing or voice; our
traffic is one-directional, and WebSockets add an upgrade handshake that some
corporate proxies and CDNs mangle, plus reconnection logic you write yourself.
vs **long polling**: works everywhere, but each answer is one held request that
must be re-issued, and you get no partial output — it solves timeouts, not
perceived latency. vs **chunked JSON / NDJSON**: perfectly workable and what
some LLM APIs do, but `EventSource` gives named events, automatic reconnect and
`Last-Event-ID` for free, and named events are what let one stream carry `meta`,
`token`, `done` and `error` without inventing a discriminator field.
**Internal working** — The connection stays open with `Transfer-Encoding:
chunked`. Each `yield` is flushed down the socket. `EventSource` parses on the
blank-line delimiter and dispatches by event name; if the connection drops it
reconnects automatically and replays `Last-Event-ID` if the server set ids.
**Common bugs** —
- *Raw text in `data:`.* An answer fragment containing `\n\n` ends the frame
  early and splits one token into two events. Fix: JSON-encode every payload —
  this is why `_sse` calls `json.dumps`.
- *nginx buffering.* The default proxy config buffers the whole response, so
  the endpoint streams perfectly in dev and behaves like a slow non-streaming
  endpoint in production. Fix: `X-Accel-Buffering: no`.
- *Missing `Cache-Control: no-cache`.* A shared proxy can serve one user's
  answer to another.
- *Errors after the first byte.* The status code is spent — a 200 is already on
  the wire. Anything that deserves a 429 or 503 must be decided **before**
  streaming starts; later failures can only be an `error` frame.
- *Holding a DB connection across the stream.* Generation takes seconds; twenty
  concurrent users exhaust the pool. Commit and close before streaming.
- *Blocking calls in an async handler.* SQLAlchemy is blocking; on the event
  loop it stalls every other request. Wrap in `run_in_threadpool`.
- *Client disconnect.* Raises `asyncio.CancelledError` inside the generator.
  Decide deliberately whether that refunds the work (we do not — the tokens were
  generated, and refunding would make disconnecting a way to get free answers).
- *Forwarding the exception text in an `error` frame* (hit for real, Phase 4).
  `api/chat.py` sent `"message": str(exc)`, so a Gemini quota error reached
  anonymous widget visitors with the vendor name and quota details in it.
  Debug: trigger a provider failure and read the frame as a stranger would.
  Fix: a fixed sentence per error *code* (`_PUBLIC_ERROR_MESSAGES`); the full
  text stays in the server log, correlated by request id. Test:
  `test_an_error_frame_never_forwards_raw_provider_text`.
**Interview questions** —
1. SSE vs WebSockets vs long polling — when is each right?
2. Why is every SSE payload JSON here rather than raw text?
3. Once you've sent a 200, how do you report an error mid-stream?
4. What is TTFT and why report it separately from total latency?
5. Why does `X-Accel-Buffering: no` exist and what breaks without it?
6. How would you resume a stream that dropped halfway?
7. Why must a streaming handler not hold a database connection?
**Mini exercise** — With the API running, `curl -N -H "X-Bot-Key: <key>" -d
'{"question":"..."}' -H 'Content-Type: application/json'
localhost:8000/widget/chat` and watch the frames arrive. Then re-run without
`-N` (curl buffers) and note that the output appears all at once — the same
lesson nginx teaches in production.
**5 takeaways** — (1) SSE is plain HTTP, one-directional, and enough.
(2) The blank line is the frame delimiter — never let payload text contain one.
(3) The status code is spent at the first byte. (4) Buffering proxies silently
un-stream your stream. (5) TTFT is the number users feel.

---

### Rate limiting & metering (token bucket)            [Phase 3]
**What it is** — Two different jobs that get confused. **Rate limiting** caps
requests *per unit time* to protect the service (short horizon, seconds).
**Metering** counts consumption *per billing period* to enforce a plan (long
horizon, a month). We do both: a token bucket in Redis, and a
`usage_records(org_id, period)` counter in Postgres.
**Problem it solves** — Without the limiter, one script on a customer's page
spends their whole monthly quota in seconds and our LLM budget with it. Without
the meter, the "100 messages on free" in PLAN §6 is marketing copy, not a rule.
**Intuition** — Rate limit = a bucket refilling at a steady drip; each request
takes a cup, and an empty bucket means wait. Metering = a cloakroom ticket taken
*before* you hand over the coat, and handed straight back if the cloakroom turns
out to be full.
**How it works (bucket)** — 1) Each identity has `(tokens, last_seen)`.
2) On a request, refill lazily by elapsed time. 3) If `tokens ≥ 1`, spend one and
allow. 4) Otherwise refuse with a `retry_after`. 5) All of it runs as one Lua
script inside Redis so it is atomic.
**How it works (meter)** — 1) `UPDATE … SET messages_used = messages_used + 1 …
RETURNING messages_used`. 2) No row? `INSERT … RETURNING` inside a savepoint;
on unique-violation, retry the UPDATE. 3) Compare to the plan cap. 4) Over →
decrement back and raise. 5) Generation fails → `release_message` refunds one.
**Math** —
```
elapsed = now − last_seen
tokens  = min(capacity, tokens + elapsed × rate)      # lazy refill
allowed = tokens ≥ 1                                   # then tokens −= 1
```
`capacity` = burst (10), `rate` = per_minute/60 tokens per second. Refill is
computed on read, so an idle bucket costs nothing to keep and is correct the
moment it is touched again. Metering has no formula beyond `used + 1` — the
whole difficulty is making that one atomic statement instead of two.
**Complexity** — bucket: O(1) time, O(1) state per identity (two numbers).
Compare a sliding-window *log*, which is O(requests) space per identity.
**Why this / why not alternatives** — vs **fixed window** ("100/min, reset on the
minute"): trivial, and allows 200 requests across a window boundary — the classic
burst-at-midnight bug. vs **sliding window log**: exact, but stores a timestamp
per request; fine at small scale, expensive at ours. vs **leaky bucket**:
smooths output to a constant rate, which is right for a queue drain and wrong
here — it forbids the burst real users legitimately produce. vs **counting
messages with `COUNT(*)` at request time** instead of a counter row: one source
of truth, no drift, and it gets slower every month on the hot path of every
message. vs **counting after success instead of reserving first**: simpler, and
it makes the cap advisory — 500 concurrent requests all pass the check and all
get answered.
**Internal working** — Redis is single-threaded and executes a Lua script
atomically, so refill-and-spend cannot interleave. Our client sets a 250ms
connect/read timeout, no retries, and a 30-second circuit breaker: after a
failure it stops attempting Redis at all for 30s and uses an in-process
`OrderedDict` LRU bucket. That fallback **fails open** — a Redis outage must not
take chat down.
**Common bugs** —
- *`burst or default`.* An explicitly configured `0` is falsy and is silently
  replaced by the default. Real bug, hit in this codebase. Fix: `is not None`.
- *Capacity 0.* A bucket that can never hold one token 429s everything — a config
  typo presenting as a total outage. Floor both values at 1.
- *Read-modify-write on the counter.* Two requests read 47, both write 48; one
  message served free. This is the **lost update** problem. Fix: `UPDATE …
  RETURNING`, one statement.
- *Default redis-py retry policy.* Exponential backoff on connection errors made
  the test suite take 43s and would add seconds to every chat request during an
  outage. Fix: tight timeouts, `Retry(NoBackoff(), 0)`, circuit breaker.
- *`IntegrityError` without a savepoint.* A failed speculative INSERT poisons the
  transaction, so the retry fails with "current transaction is aborted". Wrap in
  `db.begin_nested()`.
- *Rate-limiting on the raw credential.* Keys end up in Redis, logs and metrics
  labels. Bucket on a hash of it.
- *Refunding on client disconnect.* Lets a client get free answers by hanging up
  just before the last token.
**Interview questions** —
1. Token bucket vs fixed window vs sliding window — trade-offs?
2. Should a rate limiter fail open or fail closed? What decides?
3. Why is the increment `UPDATE … RETURNING` rather than SELECT-then-UPDATE?
4. Why reserve quota before doing the work instead of counting after?
5. Why must the bucket logic be a Lua script rather than GET then SET?
6. What is a circuit breaker and what problem did it solve here?
7. Why is `period` a `"YYYY-MM"` string in UTC rather than a DATE?
8. Two sources of truth (counter + messages table) — how do you keep them honest?
**Mini exercise** — By hand: capacity 10, rate 20/min (= 1 token per 3s). The
bucket is empty at t=0. A request arrives at t=15s, another at t=16s, another at
t=17s. Which are allowed, and what is `tokens` after each?
**5 takeaways** — (1) Rate limiting protects the service; metering enforces the
plan. Different horizons, different storage. (2) The bucket is two numbers and a
timestamp — refill lazily. (3) Atomic or it's a race: Lua in Redis, `RETURNING`
in SQL. (4) Reserve before the work, refund on failure. (5) Fail open when you
are protecting cost, closed when you are protecting security.

---

### Idempotency (safe retries)            [Phase 3]
**What it is** — An operation is **idempotent** when doing it twice has the same
effect as doing it once. Over an unreliable network the client cannot tell
"never arrived" from "arrived, reply lost", so it must be safe to retry. The
usual mechanism is an **idempotency key**: a client-generated id sent with the
request, which the server records and uses to recognise a repeat.
**Problem it solves** — A widget on a phone loses signal mid-answer. It retries.
Without a key that is a second LLM call, a second charge against the monthly
quota, and a duplicate pair of rows in the transcript — for one question the user
asked once.
**Intuition** — A cheque number. Present the same cheque twice and the bank pays
once; the number is what lets it tell a re-presentation from a second payment.
**How it works** — 1) Client sends `client_message_id` (a UUID it generates and
keeps for the life of that question). 2) `UNIQUE (conversation_id,
client_message_id)` on `messages`. 3) Before reserving quota, the endpoint looks
for an assistant row with that key. 4) Found → replay the stored answer: no LLM
call, no metering, no new rows. 5) Not found → generate, and store the key on the
assistant row. 6) If two retries race and both generate, the constraint rejects
the second and the first answer stands.
**Why this / why not alternatives** — vs **hashing the request body**: needs no
client cooperation, and it cannot distinguish "retry" from "the user genuinely
asked the same question again" — a real and common case in chat. vs **a separate
`idempotency_keys` table** (Stripe's shape): more general, stores the whole
response, and is the right answer when many endpoints need it; here exactly one
artifact is being deduplicated (the answer), so the key lives on that row.
vs **a Redis SETNX lock**: fast, and it expires — a retry after the TTL
regenerates and re-bills. The database constraint is permanent. vs **doing
nothing and letting retries duplicate**: acceptable for a read, not for anything
that costs money.
**Internal working** — The unique constraint is doing the real work, and it is
scoped to the conversation rather than being global because the value comes from
a browser and only has to be unique where it is compared. Postgres does not treat
two NULLs as equal in a unique index, so the many messages that omit a key (the
dashboard playground has no reconnect logic) coexist happily under the same
constraint.
**Where else this project relies on it** — Celery's `acks_late` means a task
killed mid-run is redelivered, so ingestion must tolerate running twice; it does,
because point ids in Qdrant are deterministic and a re-run overwrites its own
partial work. Same concept, different mechanism: **natural** idempotency from
deterministic ids, versus **enforced** idempotency from a key plus a constraint.
Alembic migrations are a third flavour — `alembic upgrade head` is idempotent
because the version table records what has already run.
**Common bugs** —
- *Key stored on the wrong row.* Ours is on the **assistant** row, because the
  answer is the artifact being deduplicated. On the user row, a retry would find
  the question and have no answer to replay.
- *Global uniqueness.* Browser-generated ids collide across users eventually;
  scoping to the conversation removes the problem entirely.
- *Checking after the expensive work.* The check must come before reserving quota
  and before calling the model, or the retry costs exactly what it was meant to
  save.
- *Assuming a key means a duplicate.* The same key in a *different* conversation
  is a different message. Tested explicitly.
- *Forgetting the race.* Two retries can arrive simultaneously and both miss the
  lookup. The constraint is the backstop; the `IntegrityError` branch keeps the
  first answer.
- *Retrying a non-idempotent endpoint.* If `POST` creates a row with no key, an
  automatic client retry silently duplicates data. This is why HTTP defines PUT
  and DELETE as idempotent and POST as not.
**Interview questions** —
1. Define idempotency. Which HTTP methods are idempotent, and why does it matter?
2. How would you make a payment endpoint safe to retry?
3. Idempotency key vs request hashing — when does each fail?
4. Why is the key scoped to a conversation rather than globally unique?
5. Two retries race past the lookup. What stops the double charge?
6. What is the difference between idempotent and "at-most-once delivery"?
7. Why does `acks_late` in Celery *require* idempotent tasks?
**Mini exercise** — Draw the timeline for: request sent → server answers →
response lost → client retries. Mark where the quota is spent, where the rows are
written, and what the second request reads. Then do it again with the two
requests overlapping.
**5 takeaways** — (1) The network cannot tell you whether your request arrived —
design for the retry. (2) A key plus a unique constraint is the cheapest correct
mechanism. (3) Check before you spend money, not after. (4) Deterministic ids
give idempotency for free; use them where you can. (5) Scope the key where it is
compared, and let NULLs opt out.

---

### Stripe subscriptions & webhooks            [Phase 6]
**What it is** — Stripe holds the card, runs the recurring charge, and tells us
what happened by POSTing signed JSON to a public URL of ours (a *webhook*). A
**subscription** is Stripe's record that a customer pays for a **price** on a
repeating schedule; a **webhook event** is a one-line notice that some object
changed, identified by an `evt_...` id.
**Problem it solves** — Money must never touch our servers. Card details, PCI
compliance, dunning (retrying a failed card for weeks), tax, invoices and
receipts are all somebody else's full-time job. We buy all of it by owning one
question: *which plan is this org entitled to right now?* Without webhooks we
would have to poll Stripe on every request to find out.
**Intuition** — A landlord who collects the rent for you. You never see the
tenant's bank; you get a note under the door saying "flat 3 has paid" or "flat 3
has moved out". Your only job is to change the lock accordingly — and to check
the handwriting on the note.
**How it works** —
1. `POST /billing/checkout` asks Stripe for a **Checkout Session**, a hosted page
   we do not build. We attach `client_reference_id = org.id` so the event that
   comes back can be traced to an org.
2. The browser is redirected to Stripe. The card `4242 4242 4242 4242` is entered
   on *Stripe's* domain, never ours.
3. Stripe POSTs `checkout.session.completed` to `/billing/webhook` with a
   `Stripe-Signature` header.
4. We verify the signature over the **raw bytes**, insert the `evt_` id into a
   ledger table (duplicate → stop), then **re-read** the subscription from the
   API rather than trusting the event body.
5. The price id on that subscription maps to a plan; `organizations.plan` is
   written. That column, and only that column, is what the limit checks read.
6. `POST /billing/portal` returns a link to Stripe's own **Customer Portal** for
   upgrades, card changes and cancellation — another page we do not build.
**Math (if any)** — The signature is `HMAC-SHA256(secret, f"{t}.{raw_body}")`,
compared in constant time. `t` is the Unix timestamp from the header; Stripe
rejects anything outside a 5-minute tolerance. `secret` is the endpoint's
`whsec_...`. HMAC (Hash-based Message Authentication Code) proves *both* that the
body is unmodified and that the sender knew the secret — a plain hash proves only
the first, since anyone can recompute it.
**Complexity** — Not algorithmic. One extra API round-trip per event, on a
request nobody is waiting for. Worth naming: the webhook is O(1) work but sits on
Stripe's retry schedule, so a slow handler gets retried, not queued.
**Why we chose it / Why not alternatives** —
- *vs polling Stripe on each request* — correct but absurd: a network call in the
  hot path of every chat message, and rate limits at any real scale.
- *vs trusting the event body instead of re-reading* — one fewer round-trip, but
  events arrive **out of order**. A `subscription.updated` delivered after a
  `deleted` would resurrect a cancelled plan. Re-reading makes the vendor the
  single source of truth about the vendor's own state.
- *vs storing entitlement only in the `subscriptions` mirror* — then a broken
  mirror row could grant a plan. `organizations.plan` is the authority; the
  mirror exists to *explain* the plan to a human, never to decide it.
- *vs hand-rolling the HMAC check* — the SDK also does constant-time comparison
  and timestamp tolerance. Hand-rolling reliably loses one of the two, and a
  signature check that loses either is decorative.
**Internal working** — Stripe queues an event per state change and delivers it at
least once, retrying any non-2xx for three days with backoff. Delivery is
therefore *at-least-once and unordered*, which is the source of both hard
problems: duplicates (solved by the `webhook_events` ledger, keyed on the event
id, inserted in the same transaction as the write) and reordering (solved by
`fetch_subscription`, since the ledger cannot help — reordered events have
*different* ids). `past_due` is deliberately treated as still entitled: it means
a renewal charge failed and Stripe is retrying, and cutting off a paying customer
mid-dunning is worse than a few free days. See also [Idempotency (safe retries)].
**Common bugs** —
- *Verifying the signature over re-serialised JSON.* Reading the body into a
  Pydantic model and re-dumping it changes whitespace and key order, so the HMAC
  never matches. The handler must read `await request.body()` — raw bytes.
- *`StripeObject` stopped subclassing `dict` in stripe 12.* `obj.get("customer")`
  raised `AttributeError: get` on **every** webhook, in the one file the suite
  never reached: all 175 tests were green because `FakeBilling` returns a
  `BillingEvent` directly and the seam sits *above* the SDK. Debug trail:
  `type(obj)` → `StripeObject`, `isinstance(obj, dict)` → False,
  `hasattr(obj, "get")` → False, while `obj["customer"]` worked fine. Fixes:
  read optional fields through a helper built on `getattr(obj, key, default)`
  (works on both SDK generations, and on plain dicts); pin the SDK to a **major
  range** (`>=15,<16`) rather than an open `>=`; and add tests that drive the
  real SDK offline — `Webhook.construct_event` and `Subscription.construct_from`
  need no network. Lesson: a fake convenient enough to test all the logic can
  leave the vendor adapter with zero coverage, and the version pin is part of
  the code.
- *Returning 4xx/5xx for an event you simply do not care about.* Stripe retries
  for three days. Unknown customer, unhandled type → **200**. Reserve non-2xx for
  failures a retry could actually fix.
- *Letting an unexpected exception escape the handler.* An `AttributeError` is
  neither `ProviderSignatureError` nor `ProviderError`, so it becomes a 500 and a
  three-day retry loop. Wrap the payload reading and translate to a typed error.
- *Two different `whsec_` values.* `stripe listen --forward-to` prints its own
  signing secret, different from the Dashboard endpoint's. Using the Dashboard's
  while running the CLI fails every signature and looks like broken code.
- *Confusing `cancel_at_period_end=true` with `status="canceled"`.* The first
  means "still paid up, will not renew" — cutting access immediately robs a
  customer of time they already paid for.
- *Trusting a plan name from the client.* `POST /checkout` may accept a plan to
  choose a *price*, but entitlement is derived from the price Stripe says was
  paid for, resolved server-side. Anything else is a free subscription.
**Interview questions** —
1. Why a webhook instead of polling? What does that buy, and what does it cost?
2. Walk through Stripe's signature scheme. Why is the timestamp inside the HMAC?
3. Your webhook returns 200 but plans never change. How do you debug it?
4. Stripe delivers the same event twice. What stops a double upgrade?
5. Stripe delivers `updated` after `deleted`. Why does the ledger not help, and
   what does?
6. When should a webhook return 500, and when is that a mistake?
7. Where does entitlement live — the subscription row or the org row? Defend it.
8. A customer's renewal charge fails. What should happen to their access, and
   when?
**Mini exercise** — On paper, take one `checkout.session.completed` event and
walk it through: signature check → ledger insert → re-read → price→plan → org
row. Now deliver the same event a second time and mark exactly which line stops
it. Then deliver a stale `updated` after a `deleted` and mark which line stops
*that* — they should be different lines.
**5 takeaways** — (1) Never hold the card; own only the entitlement question.
(2) Verify the signature over raw bytes, always. (3) At-least-once delivery makes
idempotency mandatory, not defensive. (4) Unordered delivery is a *separate*
problem from duplicates — re-read state, do not trust the body. (5) One column is
the authority on what a customer gets; everything else is a mirror.

---

### React/Next.js mental model (server vs client components)            [Phase 4]
**What it is** — React builds UI from components: functions that take props and
return markup. **State** (`useState`) is data a component remembers between
renders; changing it re-renders the component. **Effects** (`useEffect`) run
code *after* render, for things outside React (fetching, timers, listeners).
Next.js App Router adds a split: **Server Components** (the default) run only on
the server and send HTML; **Client Components** (`"use client"` at the top) are
also sent as JavaScript to the browser so they can hold state and handle clicks.
**Problem it solves** — Without the split, every page ships all its code to the
browser. Here the bot layout fetches the bot on the server (no loading flash,
no extra JS), while the grid, upload zone and chat panel must be client code
because they react to clicks, drags and a streaming answer.
**Intuition** — A restaurant: the kitchen (server) prepares dishes you never see
being made; the waiter at your table (client) responds to you in real time.
Put work in the kitchen unless it needs to respond to the diner.
**How it works** —
1. Request arrives → Next renders the Server Component tree on the server
   (it may `await` data, read `auth()`, call the API with the user's token).
2. Where it meets a `"use client"` component, it renders that too (to HTML),
   and marks it for the browser.
3. Browser shows the HTML immediately, then downloads the client JS and
   **hydrates** — attaches event handlers to the existing HTML.
4. After hydration, client state and effects take over; client-side
   navigation re-renders only the parts below the shared layout.
5. Props passed from server to client must be serializable (strings, numbers,
   plain objects — no functions, no class instances).
**Why we chose it / Why not alternatives** — vs **all client-side (Vite SPA)**:
simpler model, but every page ships a blank shell, then fetches, then renders —
a loading flash on every navigation and no server-side auth gate. vs **classic
server-rendered pages (Django/Rails templates)**: great first paint, but rich
interactivity (optimistic inserts, streaming chat) becomes hand-written DOM
code. The App Router lets each component pick the side it needs.
**Internal working** — Server Components produce a serialized tree (the "RSC
payload") rather than HTML only; client navigations fetch that payload and
React merges it into the current page without losing client state in shared
layouts. `cache()` memoizes a function for one server request.
**Common bugs** —
- *Using a hook in a Server Component* → build error "useState only works in
  Client Components". Add `"use client"`, or move the interactive part into a
  small client child (as with `bot-tabs.tsx`).
- *`export const metadata` from a client file* → build error. Keep metadata in
  a server page/layout.
- *Forgetting `await params`* (Next 15+) → `undefined` ids in URLs.
- *A context consumer rendered without its provider* (hit for real: Ctrl+K
  palette). `CommandInput`/`CommandItem` read cmdk's store from the `<Command>`
  root via React context; our `CommandDialog` wrapper renders only the dialog
  box, so with no `<Command>` inside it the store was `undefined` → `Cannot read
  properties of undefined (reading 'subscribe')` → whole page replaced by the
  error screen. Debug: the word in the error (`subscribe`) is what a store
  hook calls, so ask "whose context is this, and is its provider above me?".
  Fix: `<CommandDialog><Command>…</Command></CommandDialog>`.
- *Effect with an object/function dependency recreated every render* → an
  infinite fetch loop. Memoize it (`useApi` uses `useMemo`).
- *Writing state from a stale closure* after an `await` → lost updates. Use
  the functional form `setX(prev => …)`.
- *Hydration mismatch* — server HTML differs from the first client render
  (dates, `Math.random`, `window` checks). Render such values after mount.
- *Reusing a component across different entities* — state leaks from bot A to
  bot B. Give it `key={id}`.
- *Base UI `nativeButton` warning* (hit for real, landing page). `<Button
  render={<Link/>}>` renders an `<a>`, but Base UI's Button assumes a real
  `<button>` and wires keyboard/ARIA for one, so it logs an error on every
  render. Fix: `nativeButton={false}` whenever `render` swaps in a non-button.
- *Two design systems, one word* (hit for real, billing ticks). shadcn's
  `accent` token is a neutral *hover surface* (`#1e212b`); our brand colour is
  `accent-solid`. `text-accent` therefore drew dark-grey icons on a dark-grey
  card: present in the DOM, invisible on screen. Debug: inspect the computed
  colour, then grep the token's definition. Fix: `text-accent-solid`.
- *Rendering a field whose meaning you assumed* (hit for real, citation chips).
  The chip rendered `citation.citation` as if it were a short marker like
  `[1]`. It is actually the full label (`acme-faq.pdf pp.1-2`), so the name
  appeared twice and wrapped inside a fixed-height chip. Fix: number the
  chips ourselves (`lib/citations.ts`). Lesson: read the backend's response
  model before trusting a field name.
- *Branching on an error shape the server doesn't send* (hit for real). The bot
  grid looked for `detail.limit`, but the chatbot-cap 429 carries
  `detail.usage.chatbots_limit`, so the friendly message never showed. Accept
  both shapes, and keep the types in `api-types.ts` honest.
- *Storing what can be derived.* The onboarding checklist computes each step
  from real data (bots, statuses, conversations) instead of saving "step 2
  done". A stored flag goes stale the moment a document is deleted; derived
  state can't.
- *`setState` straight inside `useEffect`* → eslint
  `react-hooks/set-state-in-effect` (an extra render, and often a loop). If the
  value follows from props (`bots.length === 0` means no conversations),
  compute it during render instead.
**Interview questions** —
1. What is the difference between a Server and a Client Component?
2. What is hydration, and what causes a hydration mismatch?
3. Why must props from a server to a client component be serializable?
4. When does `useEffect` run, and why does it need a cleanup function?
5. Why use the functional form of `setState`?
6. What does the `key` prop do beyond silencing a list warning?
7. `useEffect` vs `useLayoutEffect` — when do you need the second?
**Mini exercise** — Add `console.log("render")` to `BotGrid` and
`console.log("effect")` inside its effect; load the page in dev and explain
why each prints twice (Strict Mode double-invokes to surface missing
cleanups). Then remove the `controller.abort()` cleanup and watch the Network
tab show two requests.
**5 takeaways** — (1) Server by default; client only where there is
interaction. (2) State changes cause renders; effects run after them.
(3) Every effect that starts something must stop it in its cleanup.
(4) Updates that depend on previous state use `prev => …`. (5) `key` is
identity — change it and React starts fresh.

---

### Optimistic UI & rollback            [Phase 4]
**What it is** — Updating the screen *as if* a request already succeeded, then
reconciling when the server answers: replace the guess with the real record,
or undo it and explain why.
**Problem it solves** — Every create/delete would otherwise wait a full network
round trip (100–800ms, more on a cold API). Here: a new bot card appears
instantly; a deleted document disappears instantly.
**Intuition** — A waiter who writes your order on the board the moment you say
it, and comes back to apologise if the kitchen is out.
**How it works** —
1. Generate a temporary client id (`temp-<uuid>`).
2. Insert a placeholder marked `pending` — visibly not-yet-real (dimmed, not
   clickable, `aria-busy`).
3. Send the request.
4. Success → replace the placeholder *by temp id* with the server's record.
5. Failure → remove it *by temp id* (or re-insert a deleted row at its old
   index) and show the real reason in a toast.
**Why we chose it / Why not alternatives** — vs **pessimistic (wait, then
update)**: simpler and never wrong, but every action feels slow; fine for
payments, where showing success before the server confirms would be a lie.
vs **a library (TanStack Query `onMutate`)**: gives the same pattern plus cache
invalidation and retries; worth it once many screens share data — today two
components use it, so plain state keeps the mechanism visible.
**Internal working** — It relies on two React facts: functional updates always
see the latest state, and lists keyed by id let React swap a placeholder for
the real row without re-mounting siblings.
**Common bugs** —
- *Rolling back to a snapshot* taken before the request → silently undoes any
  other change made in between. Roll back only the item you touched.
- *Placeholder is a link* → clicking it goes to `/bots/temp-…` (404).
- *Silent rollback* → the item flickers in and out; users think it is a glitch.
- *Using it where failure is common or costly* (payments, irreversible
  deletes) → users act on a success that never happened.
- *A poll overwriting the optimistic state* with an older server list — see
  Polling.
**Interview questions** —
1. What is optimistic UI and when should you NOT use it?
2. How do you roll back correctly when several mutations overlap?
3. Why do optimistic rows need client-generated ids?
4. How would you handle a delete that fails after the user navigated away?
5. How does TanStack Query implement this (`onMutate` / `onError` /
   `onSettled`)?
**Mini exercise** — Stop the backend, create a bot, and watch it appear then
roll back with a toast. Then change the rollback to restore a snapshot of the
whole list, create two bots quickly with the API slowed down, and observe the
second one vanish.
**5 takeaways** — (1) Show the result now, confirm later. (2) Mark the guess
as pending. (3) Reconcile by id, never by snapshot. (4) Never fail silently.
(5) Don't use it where a false success costs money.

---

### Polling (short polling, stop conditions, stale responses)            [Phase 4]
**What it is** — The client re-asks the server for state on a timer until the
state stops changing. Here: re-fetch the document list every 2 seconds while any
document is `pending` or `processing`, then stop.
**Problem it solves** — Ingestion runs in a Celery worker, seconds after the
upload request returns. Without polling the user must refresh to see "Ready".
**Intuition** — Checking a parcel tracking page every few minutes until it says
"Delivered", then closing the tab.
**How it works** —
1. Derive a boolean: "is anything unfinished?"
2. An effect depending on that boolean starts a `setTimeout` chain.
3. Each tick: skip if the tab is hidden; otherwise fetch; schedule the next
   tick only after this one finishes.
4. Discard responses that started before a local change (version counter).
5. When the boolean turns false, the effect cleanup aborts and clears the timer.
**Math** — cost ≈ (open tabs with unfinished docs) × (1 / interval). At 2s
that is 30 requests/minute per tab — fine for seconds-long ingestion, wasteful
if nothing ever finishes, which is why the stop condition matters.
**Why we chose it / Why not alternatives** — vs **WebSockets**: real push, but a
persistent connection per tab, extra infrastructure, and reconnect logic — for
updates that last a few seconds per upload. vs **SSE**: one-way push, good fit
in principle, but needs a server endpoint that subscribes to worker progress
(e.g. Redis pub/sub) — more moving parts than this needs today. vs **long
polling**: the server holds each request until something changes; fewer
requests, but ties up a server worker per waiting client.
**Internal working** — `setTimeout` chaining guarantees at most one request in
flight. `document.visibilityState` reports whether the tab is visible.
**Common bugs** —
- *`setInterval` + slow API* → overlapping requests, responses out of order,
  status flickers backwards.
- *No stop condition* → polls forever. Also check: a doc stuck in `pending`
  means no worker is running — the UI keeps polling, which is visible proof.
- *Effect depends on the data array* → the poller restarts on every update.
- *Stale response overwrites a local change* → deleted rows reappear.
- *No cleanup on unmount* → timers keep firing after leaving the page.
**Interview questions** —
1. Polling vs long polling vs SSE vs WebSockets — when is each right?
2. Why `setTimeout` chaining instead of `setInterval`?
3. How do you stop polling, and what happens if you forget?
4. How do you prevent a stale response from overwriting newer state?
5. How would you add exponential backoff (increasing the wait after each
   failure, e.g. 2s → 4s → 8s) and why?
**Mini exercise** — Stop the Celery worker, upload a PDF, and watch it stay
"Queued" while the Network tab shows a request every 2s. Start the worker and
watch it go processing → ready and the requests stop.
**5 takeaways** — (1) Poll only while something can change. (2) Chain
timeouts; never overlap. (3) Pause in hidden tabs. (4) Guard against stale
responses. (5) Upgrade to push only when polling's cost is real.

---

### RAG evaluation: Hit@k, MRR, answer accuracy, refusal precision/recall            [Phase 7]
**What it is** — Measuring a RAG bot with a fixed *golden set* (questions with
known answers and known source passages), scored separately at each stage.
Retrieval is scored with Hit@k and MRR, generation with answer accuracy and
citation rate, and hallucination control with refusal precision/recall.
**Problem it solves** — "The bot seems fine" can't be compared across commits.
A single accuracy number can't say *where* it broke: did retrieval miss the
passage, or did the LLM misread a passage it was given? Stage-wise metrics
point at the stage that failed.
**Intuition** — A car service. Checking only "does it drive?" (overall
accuracy) tells you nothing about which part failed. Separate tests for
brakes (retrieval) and engine (generation) show you what to repair.
**How it works** —
1. Fixed corpus with invented facts, so the LLM can't answer from memory.
2. Golden set: per question, required facts, evidence phrases, answerable or not.
3. Run the real pipeline (retrieve → rerank → generate) under an isolated tenant.
4. Retrieval score: where does the evidence phrase rank among the top-k chunks?
5. Answer score: does the answer contain every required fact? Does it refuse when it should?
6. Re-run with one change (e.g. `--reranker noop`) and compare. This is called
   an *ablation*: remove one component to measure what it contributes.
**Math** —
- Hit@k = (1/|Q|) Σ_q 𝟙[rank_q ≤ k] — Q = answerable questions, rank_q = position
  of the first chunk containing the evidence, 𝟙 = 1 if true else 0.
- MRR@k = (1/|Q|) Σ_q 1/rank_q, with 1/rank_q = 0 if not in the top k.
  Rank 1 → 1, rank 2 → 0.5, rank 3 → 0.33. Hit@k is a cutoff (yes or no); MRR
  also rewards ranking the passage *higher*.
- Refusal recall = refused∩unanswerable / unanswerable ("did it decline when it should?").
- Refusal precision = refused∩unanswerable / all refusals ("were its refusals justified?").
- p-th percentile (nearest rank) = sorted_values[⌈p/100 · n⌉ − 1].
**Complexity** — O(Q · (retrieval + one LLM call)). Cost is dominated by the LLM
calls, so a 29-question run costs 29 calls per configuration.
**Why we chose it / Why not alternatives** —
- *Phrase-match grading vs LLM-as-judge.* Phrase matching is free, deterministic
  and auditable. A judge catches paraphrases but costs calls and its verdicts vary.
  Start deterministic and add a judge only for answers that fail phrase matching.
- *RAGAS / DeepEval frameworks.* They give faithfulness and context-precision
  scores via LLM judges. They're useful at scale, but they add a dependency and
  hide the definitions. For learning, compute the metrics by hand first.
- *Recall@k (fraction of all relevant chunks retrieved).* Equal to Hit@k
  when each question has one evidence passage, which is true for most of ours.
- *Evidence phrases vs chunk-ID labels.* Phrases survive re-chunking; IDs don't.
**Internal working** — `evals/run_eval.py` calls `ingest_file`, `retrieve` and
`stream_answer` directly (the same functions the API uses), times each stage,
scores with pure functions (`evidence_rank`, `contains_all_groups`,
`is_strict_refusal`), excludes errored calls from the denominators, and saves
every answer to `evals/results/*.json` so any verdict can be audited.
**Common bugs** —
- Over-broad accepted wordings: `"IT"` case-insensitively matches "it" in any
  sentence, so the question always passes. Flag wordings under 4 characters.
- Curly apostrophes: "don’t" ≠ "don't", so refusals get scored as
  hallucinations. Normalize quotes and dashes before matching.
- Counting quota errors as wrong answers turns an outage into "0% accuracy".
  Exclude errors and report them separately.
- Evidence phrase split across a chunk boundary, so no single chunk contains
  it. Keep phrases short.
- Retrying only rate limits: a transient "server disconnected" became an
  excluded question (u03). Retry rate-limit, timeout and unavailable errors;
  record auth/invalid-request errors immediately.
- Saturated benchmark: 6 chunks with top-6 meant Hit@6 = 100% by construction
  (v1). Keep the corpus at least 5x top-k before trusting retrieval metrics.
**Measured in this project (v2, 30 chunks, 46 Qs)** — reranker on/off: Hit@1
86.5/64.9%, MRR 0.919/0.770, answer accuracy 100/94.6%, retrieval p50
12.6 s/27 ms. Without reranking, a look-alike passage from another document
produced a confident, cited, wrong answer. See docs/eval_results.md.
**Interview questions** —
1. Why measure retrieval and generation separately? 2. Hit@k vs MRR: when do they
disagree? 3. How do you evaluate hallucination in a RAG system? 4. Why include
unanswerable questions? 5. LLM-as-judge: pros, cons, and how to calibrate it.
6. How big must an eval set be before a 5-point improvement is real?
7. What's an ablation and why run one on the reranker?
**Mini exercise** — By hand: evidence ranks for 5 questions are 1, 3, missing,
2, 1. Compute Hit@1, Hit@3 and MRR. (Answer: 0.4, 0.8, (1+⅓+0+½+1)/5 = 0.567.)
**5 takeaways.** (1) Score each stage, not just the end result. (2) Invented
facts keep the model's memory out of the score. (3) Unanswerable questions
measure hallucination. (4) Deterministic grading first. (5) Small sets catch
regressions, not 2-point differences.

---

### N+1 queries & correlated subqueries            [Phase 4]
**What it is** — The N+1 problem: one query fetches a list of N rows, then the
code runs one more query *per row* for related data, so N+1 queries in total. A
correlated subquery fixes it: an inner SELECT that refers to the outer row,
evaluated by the database inside the single outer query.
**Problem it solves** — The Conversations inbox needs, for each of 50 threads,
its bot name, message count and first question. Done per row from the browser,
that is 1 + 2×50 = 101 HTTP requests, and the page gets slower as the inbox
gets busier.
**Intuition** — A librarian who fetches 50 books one trip at a time, versus
one who takes the whole list to the shelves once.
**How it works** — 1) Outer query: conversations, filtered by `org_id`, joined
to `chatbots` for the name. 2) `count(messages) WHERE conversation_id =
outer.id` as a scalar subquery column. 3) `first user message ORDER BY
created_at LIMIT 1` as another. 4) SQLAlchemy: `.correlate(Conversation)
.scalar_subquery()`. 5) One round trip; Postgres runs each subquery per row
using the index on `messages.conversation_id`.
**Math** — Latency ≈ queries × round-trip time. At 5 ms per round trip, 101
queries cost ~505 ms in network waits alone; 1 query costs ~5 ms plus
execution.
**Complexity** — Still O(N) subquery executions, but inside the database,
each an index lookup O(log M), and no network hop per row.
**Why this / alternatives** — vs `GROUP BY` with a join: fine for the count,
but awkward for "first message" (needs a window function). vs eager-loading
every message (`selectinload`): one extra query, but it ships every message
body just to count them. vs a denormalised `message_count` column: fastest to
read, but a counter that every write must keep in sync, so it drifts.
**Internal working** — The planner sees the correlation (`messages
.conversation_id = conversations.id`) and runs the subquery as a nested-loop
probe per outer row. With `LIMIT 50` on the outer query, it is at most 100
index probes.
**Common bugs** — Forgetting `.correlate(...)`: SQLAlchemy may auto-correlate
the wrong table, or turn the subquery into a cross join that returns the same
count on every row. Detecting N+1 by eye is hard; turn on SQL echo
(`echo=True`) and count the statements one page load triggers. The frontend
version of the same bug: rendering a list, then calling `/count` per row
inside `.map()`.
**Interview questions** — 1. What is the N+1 problem, and how do you detect
it? 2. Correlated subquery vs JOIN + GROUP BY: when is each better? 3. Why
not store `message_count` on the row? 4. How does an ORM's lazy loading cause
N+1 silently? 5. Why keep `org_id` in the WHERE clause even though the join
"can only" reach the same org's bots?
**Mini exercise** — With SQL echo on, load the inbox once and count the
statements. Then rewrite it as list + per-row `/count` calls and compare.
**5 takeaways.** (1) Queries per page should not grow with rows per page. (2)
Correlated subqueries move the loop into the database. (3) Count statements,
don't guess. (4) Denormalised counters trade read speed for drift. (5) Tenant
filters stay in every query, even the "impossible" paths.

---

### Credential rotation & revocation            [Phase 4]
**What it is** — Rotation replaces a credential with a fresh one; revocation
makes the old one stop working. For our widget key (a *bearer* credential:
whoever holds it can use it), one database write does both.
**Problem it solves** — The bot key is public by design (it sits in page
HTML), so someone can copy it onto their own site and spend your message
quota. The owner needs a "kill this key now" button that doesn't mean
deleting the bot and its documents.
**Intuition** — Re-keying a lock. Every copy of the old key stops working the
moment the new cylinder goes in. Nothing needs to be collected back.
**How it works** — 1) Owner clicks "Regenerate" (confirm dialog). 2)
`POST /api/bots/{id}/rotate-key` (owner-only, scoped by `org_id`). 3) The
server writes `generate_public_key()` (CSPRNG) into `chatbots.public_key`.
4) Every widget request looks the key up in the DB, so the old key 401s on the
next request. 5) The new snippet is shown; the owner re-pastes it.
**Math** — 32 random bytes = 256 bits; guessing a live key takes ~2²⁵⁵ tries
on average.
**Why this design / alternatives** — vs a JWT with an expiry: can't be
revoked early without a deny-list, which means a DB lookup anyway. vs keeping
the old key valid for a grace period: smoother for embeds, but a leaked key
then stays live exactly when you want it dead. vs a cache in front of the key
lookup: faster, but revocation now waits for the cache TTL to expire.
**Internal working** — The key column is `UNIQUE` and indexed (it is the
hottest read in the system), so rotation is one UPDATE and lookup stays one
index probe.
**Common bugs** — Logging the key value in the audit line (it turns logs into
a key store; we log only ids). Caching key → bot resolution and forgetting to
invalidate it on rotate. Letting members rotate: it breaks every live embed,
so it is owner-only, like delete. Returning 403 for another org's bot leaks
that the id exists, so we return 404.
**Interview questions** — 1. Rotation vs revocation: are they the same thing
here, and why? 2. Why can't a stateless JWT be revoked instantly? 3. Who
should be allowed to rotate, and why? 4. How would you add a grace period
safely? 5. Why `secrets` and not `random`?
**Mini exercise** — Rotate a key, then curl `/widget/config` with the old and
new keys and explain both status codes.
**5 takeaways.** (1) Bearer credentials need a kill switch. (2) A DB lookup on
every use makes revocation instant. (3) Caches and grace periods trade safety
for speed. (4) Never log secrets, even public ones. (5) Destructive operations
are owner-only.

---

### Accessible charts & meters            [Phase 4]
**What it is** — Making data visuals readable by everyone: keyboard and
screen-reader users, colour-blind users, and people who need the numbers in
a table. Built here without a chart library (`components/usage/`).
**Problem it solves** — A bare `<div>` bar chart is invisible to a screen
reader and unusable without a mouse. And a meter that turns red with no text
excludes about 8% of men (red-green colour blindness).
**Intuition** — A museum exhibit with a braille plaque and an audio guide: the
same information, more than one way in.
**How it works** — 1) Quotas use `role="meter"` with `aria-valuenow/max/text`.
2) Severity is colour *plus* an icon and a word ("Nearly full"). 3) The chart
is one focusable group; arrow keys move a highlighted day, and an
`aria-live` region reads it out. 4) The tooltip only enhances: a "Show as
table" view carries every number. 5) Colours come from the validated accent
token, checked for ≥3:1 contrast on both theme surfaces. 6) Fills animate
`transform: scaleX`, not `width`, and honour `prefers-reduced-motion`.
**Math** — WCAG contrast ratio = (L₁ + 0.05) / (L₂ + 0.05), where L is
relative luminance; non-text marks need ≥ 3:1. "Nice" axis maximum: round
up to 1, 2 or 5 × 10ⁿ.
**Why hand-rolled / alternatives** — vs Recharts/Chart.js: ~100 kB for one
series of 30 bars, plus restyling to match our tokens. vs `<canvas>`: no DOM,
so no screen-reader structure without a parallel table. A library earns its
place for zooming, brushing or many series.
**Common bugs** — Making each of 30 bars a Tab stop (tab fatigue); use one
stop plus arrow keys. Hit targets only as big as a 3px bar; make the whole
column the target. Showing UTC dates in local time, so a user west of UTC sees
every bar labelled a day early (`timeZone: "UTC"`). A gap-filled series
drawn as a line that interpolates across days with no data; the server
zero-fills instead.
**Interview questions** — 1. Why is colour alone not enough for status? 2.
How do you make a chart keyboard-accessible without 30 tab stops? 3.
`role="meter"` vs `role="progressbar"`? (A meter is a level within a range;
a progressbar is a task moving toward completion.) 4. Why animate
`transform` instead of `width`? 5. When is a chart library worth its weight?
**Mini exercise** — Tab to the usage chart with the screen off (or a screen
reader on) and read every day's value using only the keyboard.
**5 takeaways.** (1) Every value has a non-visual path. (2) Colour plus icon
plus word. (3) One tab stop, arrow keys inside. (4) Tooltips enhance; tables
guarantee. (5) Animate the compositor (transform/opacity), not layout.
