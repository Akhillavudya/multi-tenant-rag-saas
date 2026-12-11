"""Application configuration.

All environment access happens HERE. No other module calls os.getenv, so the
set of knobs this app has is exactly the set of fields below — and a typo in
.env fails loudly at startup instead of silently becoming None mid-request.
"""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),  # works whether run from repo root or backend/
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",  # tolerate frontend/worker keys sharing the same .env
    )

    # --- App ---
    app_env: Literal["development", "production"] = "development"
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"
    api_host: str = "0.0.0.0"
    api_port: int = 8000

    # --- Datastores ---
    database_url: str = "postgresql+psycopg://ragsaas:ragsaas@localhost:5432/ragsaas"
    redis_url: str = "redis://localhost:6379/0"
    qdrant_url: str = "http://localhost:6333"
    qdrant_api_key: str | None = None
    qdrant_collection: str = "chunks"

    # --- Provider selection (Phase 1) ---
    llm_provider: Literal["gemini", "groq", "ollama", "anthropic", "openai"] = "gemini"
    embedding_provider: Literal["bge_local", "openai"] = "bge_local"
    rerank_provider: Literal["bge_local", "cohere", "noop"] = "bge_local"

    # --- Provider credentials (Phase 1) ---
    gemini_api_key: str | None = None
    groq_api_key: str | None = None
    ollama_base_url: str = "http://localhost:11434"
    anthropic_api_key: str | None = None
    openai_api_key: str | None = None
    cohere_api_key: str | None = None

    # --- Model names (optional; None = the provider module's DEFAULT_MODEL) ---
    # Vendors retire models on their own schedule (Groq dropped
    # llama-3.3-70b-versatile, Google dropped gemini-2.0-flash). With the name
    # only in code, a retirement is a code change + redeploy; here it is a
    # one-line .env edit and a restart.
    gemini_model: str | None = None
    groq_model: str | None = None

    # --- Auth (Phase 2) ---
    clerk_secret_key: str | None = None
    clerk_publishable_key: str | None = None
    clerk_jwks_url: str | None = None
    # The `iss` claim we require on every session token. Verifying it is what
    # stops a validly-signed token from a DIFFERENT Clerk instance (anyone can
    # create one for free) being accepted here — the signature would check out
    # against that instance's JWKS, so the issuer is the real tenant boundary.
    clerk_issuer: str | None = None
    # How long a fetched JWKS document is trusted before refetching. Clerk
    # rotates signing keys; an unknown `kid` forces an immediate refetch anyway,
    # so this only bounds how long a REVOKED key stays accepted.
    clerk_jwks_cache_seconds: int = 3600

    # --- Chat (Phase 3) ---
    # Where an LLM failure falls back to. `None` disables fallback entirely,
    # which is the honest setting when only one provider is configured — a
    # fallback that cannot authenticate turns one clean error into two.
    # Deliberately a separate knob from `llm_provider`: pointing both at the
    # same vendor would "fall back" onto the outage we are trying to escape.
    llm_fallback_provider: (
        Literal["gemini", "groq", "ollama", "anthropic", "openai"] | None
    ) = "groq"

    # How many earlier messages of a conversation are replayed to the model.
    # Counted in messages, not turns: 6 is three question/answer pairs. Bounded
    # because history is resent on EVERY request, so an unbounded transcript
    # grows the prompt (and the latency, and the cost) without limit.
    chat_history_messages: int = 6

    # Per-widget-key rate limit, as a token bucket (see security/rate_limit.py).
    # `per_minute` is the sustained refill rate; `burst` is how many requests
    # may arrive at once before throttling starts. Burst > 0 matters because
    # real users send a question, read, then send another — a strict
    # one-per-3-seconds limiter punishes that pattern for no benefit.
    chat_rate_limit_per_minute: int = 20
    chat_rate_limit_burst: int = 10

    # Browser origins allowed to call the API. Default "*" because the widget
    # is embedded on customers' own domains, which we do not know in advance.
    # Safe here only because authentication is a HEADER (bot key or bearer
    # token), never a cookie: a hostile page cannot make the browser attach a
    # credential it does not already have. If cookie auth is ever introduced,
    # this must become an explicit list on the same day.
    cors_origins: list[str] = ["*"]

    # --- Uploads (Phase 2) ---
    # Local disk in dev; Phase 7 swaps this for object storage on the Oracle
    # box. Kept as a setting rather than a constant so the worker and the API,
    # which are separate processes, can be pointed at the same shared path.
    upload_dir: Path = Path(".data/uploads")
    # Rejected before the bytes are written, not after. 25MB is roughly a
    # 500-page PDF; the ceiling exists so one upload cannot fill the disk.
    max_upload_bytes: int = 25 * 1024 * 1024

    # --- Billing (Phase 6) ---
    # `stripe` in every environment; `fake` is selected explicitly by tests via
    # the factory's `name` argument, never by config. A provider that grants
    # paid plans without taking money must not be one env var away from
    # production — the other providers can default freely, this one cannot.
    billing_provider: str = "stripe"

    stripe_secret_key: str | None = None
    stripe_webhook_secret: str | None = None

    # Price ids (`price_...`) created once by hand in the Stripe dashboard, per
    # PLAN §6. Config rather than a `prices` table because they are deployment
    # identity, not data: test mode and live mode have entirely different ids
    # for the same product, and a DB row would have to be edited on every
    # environment while an env var is already per-environment. There is no free
    # price — free is the absence of a subscription, not a $0 one, which keeps
    # Stripe out of the path of every org that never pays.
    stripe_price_pro: str | None = None
    stripe_price_business: str | None = None

    # Where Stripe sends the browser back to. Configured rather than derived
    # from the request, because the request's Host header is attacker-controlled
    # and this value ends up in a redirect — deriving it is a textbook open
    # redirect. Dev default matches the Next.js dashboard.
    frontend_base_url: str = "http://localhost:3000"

    # --- Derived ---
    @property
    def is_production(self) -> bool:
        return self.app_env == "production"


@lru_cache
def get_settings() -> Settings:
    """Cached so .env is parsed once per process, and so tests can override the
    whole config by clearing the cache rather than monkeypatching os.environ."""
    return Settings()


settings = get_settings()
