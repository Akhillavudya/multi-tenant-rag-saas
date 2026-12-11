/**
 * TypeScript mirror of backend/app/api/schemas.py.
 *
 * Hand-written rather than generated from the OpenAPI schema. That is a real
 * tradeoff: generated types cannot drift, these can. It is taken deliberately
 * for now because the generator's output for FastAPI enums and `X | None` is
 * verbose and unreadable, and because this file doubles as documentation of
 * the contract while the API is still moving. When the API stabilises, swapping
 * to `openapi-typescript` replaces this file and nothing else — every consumer
 * imports the names, not the file's origin.
 *
 * THE RULE THAT SURVIVES ANY SUCH SWAP: no request type here has `org_id`.
 * The backend forbids it (`extra="forbid"` → 422) and resolves tenant scope
 * from the verified Clerk token. Adding it here would be the first step of
 * building a bug the server already refuses to have.
 */

// --------------------------------------------------------------------------
// Enums — string literal unions, not TS `enum`
// --------------------------------------------------------------------------
//
// A TS `enum` compiles to a runtime object and its members are not assignable
// from plain strings, so `status === "ready"` stops type-checking and every
// comparison needs an import. These are Python StrEnums on the wire: plain
// strings. Modelling them as literal unions keeps JSON round-tripping exact
// and still gives exhaustiveness checking in a `switch`.

export type PlanTier = "free" | "pro" | "business";

export type ChatbotStatus = "draft" | "ready" | "disabled";

/** PENDING → PROCESSING → READY | FAILED. See tables.py on why the first two
 *  are distinct: collapsing them hides "queue with no worker" behind a status
 *  that looks like normal progress. */
export type DocumentStatus = "pending" | "processing" | "ready" | "failed";

export type SourceType = "file" | "url";

export type Channel = "widget" | "playground";

export type MessageRole = "user" | "assistant";

/** Statuses that will never change without a new upload — polling can stop. */
export const TERMINAL_DOCUMENT_STATUSES: readonly DocumentStatus[] = [
    "ready",
    "failed",
];

// --------------------------------------------------------------------------
// Chatbots
// --------------------------------------------------------------------------

/**
 * How a bot looks when embedded on a customer's website (Phase 5).
 *
 * Every field is optional here and REQUIRED on the wire: the server always
 * returns a complete object (bots created before this column existed are
 * validated up from `{}`), but a PATCH sends whichever subset the form
 * changed. Two shapes would be two types to keep in sync, so the optionality
 * lives on the update type below instead.
 *
 * Note what is absent: no model, no top_k, no system prompt. This object is
 * rendered by a browser on someone else's site, and a setting a browser
 * renders is a setting a browser can be made to lie about — anything that
 * costs money or changes behaviour stays on the server side of the fence.
 */
export interface WidgetSettings {
    greeting: string;
    launcher_label: string;
    /** CSS hex, `#rgb` or `#rrggbb`. The server rejects anything else — the
     *  value is interpolated into a stylesheet inside the widget iframe. */
    accent: string;
    position: "right" | "left";
    /** At most four. Shown as chips while the conversation is empty. */
    suggested_questions: string[];
    /** Hostnames allowed to embed this bot; empty means any. Advisory, not a
     *  security boundary — see `security/bot_key.py` on the server. */
    allowed_domains: string[];
    /** Free-tier orgs always get `true` back from the widget config endpoint,
     *  whatever is stored here. Removing the footer is a paid feature. */
    show_branding: boolean;
}

export interface Chatbot {
    id: string;
    name: string;
    system_prompt: string | null;
    /** Per-bot provider/model overrides. Untyped on the wire (`dict`) because
     *  the valid keys depend on which providers the server has configured —
     *  Phase 4.5 reads them from the API rather than hardcoding a list. */
    model_overrides: Record<string, unknown>;
    embedding_model: string;
    dimension: number;
    status: ChatbotStatus;
    /** Widget credential, `pk_…`. Public by design: it ships inside a <script>
     *  tag on the customer's own site and authorizes chatting with this bot and
     *  nothing else. It cannot read or modify documents. */
    public_key: string;
    widget_settings: WidgetSettings;
    /** ISO 8601 UTC. */
    created_at: string;
}

export interface ChatbotCreate {
    name: string;
    system_prompt?: string | null;
    model_overrides?: Record<string, unknown>;
}

/** Every field optional — this is a PATCH. The settings form saves one field at
 *  a time; a PUT would make it resend untouched values and silently revert a
 *  concurrent edit. */
export interface ChatbotUpdate {
    name?: string;
    system_prompt?: string | null;
    model_overrides?: Record<string, unknown>;
    status?: ChatbotStatus;
    /** Sent WHOLE, unlike the fields above. The server stores it in one JSONB
     *  column that it reads and writes as a unit, so a partial object would
     *  clear the keys it omitted. Spread the current settings and override the
     *  changed key. */
    widget_settings?: WidgetSettings;
}

// --------------------------------------------------------------------------
// Documents
// --------------------------------------------------------------------------

export interface DocumentRecord {
    id: string;
    chatbot_id: string;
    filename: string;
    source_type: SourceType;
    source_url: string | null;
    status: DocumentStatus;
    /** Populated only when status is "failed". Written to be shown to the user:
     *  most causes (scanned PDF, encrypted file) are self-fixable. */
    error: string | null;
    pages: number | null;
    /** A READY document with 0 chunks is a bug — surfacing the count is what
     *  makes it visible instead of leaving the user wondering. */
    chunk_count: number;
    created_at: string;
    updated_at: string;
}

// --------------------------------------------------------------------------
// Chat
// --------------------------------------------------------------------------

export interface Citation {
    /** Display label as it appears inline in the answer, e.g. "[1]". */
    citation: string;
    document_id: string;
    source: string;
    page_start: number | null;
    page_end: number | null;
    score: number | null;
}

export interface Message {
    id: string;
    role: MessageRole;
    content: string;
    citations: Citation[] | null;
    tokens_in: number | null;
    tokens_out: number | null;
    latency_ms: number | null;
    created_at: string;
}

export interface Conversation {
    id: string;
    chatbot_id: string;
    channel: Channel;
    started_at: string;
    last_message_at: string;
}

export interface ConversationDetail extends Conversation {
    messages: Message[];
}

/** One row of the org-wide inbox (`GET /api/conversations`). Carries the
 *  bot name, length and first question so the list renders without a
 *  follow-up request per row. */
export interface ConversationSummary extends Conversation {
    chatbot_name: string;
    message_count: number;
    preview: string | null;
}

// --------------------------------------------------------------------------
// Providers (4.5) and daily usage (4.6)
// --------------------------------------------------------------------------

/** Read from the backend's factory registry — never hardcoded here, so a
 *  provider added server-side shows up in the picker with no frontend change. */
export interface Providers {
    llm: {
        available: string[];
        default: string;
        fallback: string | null;
    };
}

export interface DailyUsage {
    /** Oldest first, one entry per UTC day, zero-filled by the server. */
    days: { date: string; messages: number }[];
}

export interface ChatRequest {
    question: string;
    /** Omit to start a new thread. The server verifies any supplied id belongs
     *  to the same (org, chatbot) and starts a fresh one if it does not. */
    conversation_id?: string;
    /** Idempotency key. A dropped connection retried with the same value
     *  returns the stored answer instead of paying to generate a second one. */
    client_message_id?: string;
}

// --------------------------------------------------------------------------
// Usage
// --------------------------------------------------------------------------

/**
 * Two shapes of limit live here and the difference drives the UI:
 * chatbots/documents are STOCKS (delete one, free a slot) while messages are a
 * monthly FLOW that resets — which is why only messages carry a `period`.
 */
export interface Usage {
    plan: PlanTier;
    chatbots_used: number;
    chatbots_limit: number;
    documents_used: number;
    documents_limit: number;
    /** "YYYY-MM" in UTC. */
    period: string;
    messages_used: number;
    messages_limit: number;
}

/** The trimmed usage the chat stream reports inline, per SSE `meta`/`done`. */
export interface StreamUsage {
    plan: PlanTier;
    period: string;
    messages_used: number;
    messages_limit: number;
    messages_remaining: number;
}

// --------------------------------------------------------------------------
// SSE frames — discriminated union on `event`
// --------------------------------------------------------------------------
//
// Order on the wire: meta → token* → (done | error).
//
// REPLAY IS THE TRAP. When the server recognises a repeated
// `client_message_id` it replays the stored answer, and those frames carry
// `replayed: true` while OMITTING chatbot_id, usage, refused, provider and
// ttft_ms. Every one of those is therefore optional here. Marking them
// required would type-check fine and crash on exactly the retry path that
// exists to make failures graceful.

export interface SseMeta {
    conversation_id: string;
    chatbot_id?: string;
    usage?: StreamUsage;
    replayed?: boolean;
}

export interface SseToken {
    text: string;
}

export interface SseDone {
    conversation_id: string;
    message_id: string;
    citations: Citation[];
    /** True when the model declined to answer because retrieval found nothing
     *  relevant. A refusal is a CORRECT outcome, not an error — the UI shows it
     *  as "not in your documents", never as a failure. */
    refused?: boolean;
    provider?: string;
    latency_ms?: number;
    /** Time to first token, in ms — how long the user stared at a blank box. */
    ttft_ms?: number;
    usage?: StreamUsage;
    replayed?: boolean;
}

export type SseErrorCode =
    | "provider_unavailable"
    | "provider_error"
    | "search_unavailable"
    | "bad_request"
    | "internal_error";

export interface SseError {
    error: SseErrorCode;
    message: string;
    conversation_id?: string;
}

export type ChatStreamEvent =
    | { event: "meta"; data: SseMeta }
    | { event: "token"; data: SseToken }
    | { event: "done"; data: SseDone }
    | { event: "error"; data: SseError };

// --------------------------------------------------------------------------
// Error bodies — discriminated union on `error`
// --------------------------------------------------------------------------
//
// FastAPI wraps every raised detail as {"detail": <detail>}, so the union below
// describes the *inner* value. A 429 arrives in three distinguishable shapes
// and they mean different things to the user: back off and retry vs. delete
// something vs. wait until next month.

export interface RateLimitedDetail {
    error: "rate_limited";
    message?: string;
}

/** Message quota exhausted for the month. Carries full usage so the UI can say
 *  "412 of 400" without a second request. */
export interface MessageQuotaDetail {
    error: "plan_limit_reached";
    message?: string;
    usage: Usage;
}

/** A countable resource cap (chatbots, documents) was hit. */
export interface ResourceQuotaDetail {
    error: "plan_limit_reached";
    message?: string;
    resource: string;
    period?: string;
    used: number;
    limit: number;
    /** ISO 8601. Present only for resources that reset. */
    resets_at?: string;
}

export type ApiErrorDetail =
    | RateLimitedDetail
    | MessageQuotaDetail
    | ResourceQuotaDetail
    | { error?: string; message?: string; [key: string]: unknown }
    /** FastAPI's own validation errors and HTTPException(detail="...") both
     *  produce a bare string or a list. */
    | string;

export function isPlanLimitDetail(
    detail: unknown,
): detail is MessageQuotaDetail | ResourceQuotaDetail {
    return (
        typeof detail === "object" &&
        detail !== null &&
        (detail as { error?: unknown }).error === "plan_limit_reached"
    );
}

export function isRateLimitedDetail(
    detail: unknown,
): detail is RateLimitedDetail {
    return (
        typeof detail === "object" &&
        detail !== null &&
        (detail as { error?: unknown }).error === "rate_limited"
    );
}

// --------------------------------------------------------------------------
// Billing (Phase 6)
// --------------------------------------------------------------------------

/** The plans a customer can actually buy. Free is the absence of a
 *  subscription, not a $0 one, so it is not purchasable and the checkout call
 *  will not type-check with it. */
export type PaidPlan = Extract<PlanTier, "pro" | "business">;

/**
 * Stripe's subscription lifecycle, mirrored.
 *
 * Note the trailing `| (string & {})`: it keeps every known value
 * autocompleting while still ACCEPTING an unknown one, because Stripe can add
 * a status without asking us and the backend deliberately stores whatever
 * arrives. A closed union here would make the frontend the one place that
 * crashes on a status the backend handled gracefully.
 */
export type SubscriptionStatus =
    | "active"
    | "trialing"
    | "past_due"
    | "canceled"
    | "unpaid"
    | "incomplete"
    | "incomplete_expired"
    | "paused"
    | (string & {});

/**
 * GET /billing/subscription.
 *
 * `plan` and `limits` come from the ORG row — the same column the backend
 * enforces — not from the subscription. A cancelled Pro subscription still
 * records "pro" server-side while the org sits on free caps, so rendering the
 * subscription's plan would show a tier the user does not actually have.
 *
 * `status` is null for an org that has never paid. That is the COMMON case, and
 * the one a UI forgets to handle if the type does not force it.
 */
export interface Subscription {
    plan: PlanTier;
    status: SubscriptionStatus | null;
    /** True when the customer cancelled but the paid period has not elapsed.
     *  Status is still "active" in that window — this flag is the only way to
     *  tell "active" from "active, ending on the 30th". */
    cancel_at_period_end: boolean;
    /** ISO 8601, or null when the vendor has not set a period yet. */
    current_period_end: string | null;
    limits: Record<string, number>;
}

/** POST /billing/checkout and /billing/portal both return only a URL. */
export interface BillingRedirect {
    url: string;
}
