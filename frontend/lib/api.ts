import type {
    ApiErrorDetail,
    BillingRedirect,
    Chatbot,
    ChatbotCreate,
    ChatbotUpdate,
    ChatRequest,
    ChatStreamEvent,
    Conversation,
    ConversationDetail,
    ConversationSummary,
    DailyUsage,
    DocumentRecord,
    PaidPlan,
    Providers,
    Subscription,
    Usage,
} from "./api-types";

/**
 * The only module that speaks HTTP to the backend.
 *
 * Everything funnels through `request()` so that four things can never be
 * forgotten by a caller: the bearer token, the base URL, error parsing, and
 * the request id used to correlate a browser failure with a server log line.
 *
 * NOT here, on purpose: `org_id`. It is never sent, in any call, in any shape.
 * The API resolves the caller's org from the verified Clerk token and would
 * reject the field anyway (`extra="forbid"` → 422). A client-supplied tenant
 * id is the single mistake that would turn every "filter by org_id" in the
 * backend into "filter by whatever the attacker typed".
 */

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** Supplied by Clerk's `useAuth().getToken`. Returns null when signed out. */
export type TokenGetter = () => Promise<string | null>;

/**
 * A failed API call, with the reason preserved.
 *
 * Subclassing Error rather than returning a `{ ok, error }` result keeps the
 * happy path free of unwrapping — `const bots = await api.listChatbots()` reads
 * as the value it is. The cost is that callers must remember to catch, which
 * React error boundaries and TanStack Query both do by default.
 */
export class ApiError extends Error {
    readonly status: number;
    readonly detail: ApiErrorDetail;
    /** Server-generated correlation id, echoed in X-Request-ID. Show it in the
     *  UI on a 500 — it is what turns "it broke" into a searchable log query. */
    readonly requestId: string | null;

    constructor(
        status: number,
        detail: ApiErrorDetail,
        requestId: string | null,
        message?: string,
    ) {
        super(message ?? extractMessage(detail, status));
        this.name = "ApiError";
        this.status = status;
        this.detail = detail;
        this.requestId = requestId;
    }

    /** True when retrying the identical request could plausibly succeed. */
    get isRetryable(): boolean {
        return this.status === 429 || this.status >= 500;
    }
}

/** Thrown when the caller aborts (navigating away, typing a new query). Kept
 *  distinct so the UI does not render "request failed" for a cancellation the
 *  user themselves caused. */
export class ApiAbortError extends Error {
    constructor() {
        super("Request cancelled");
        this.name = "ApiAbortError";
    }
}

/**
 * One user-facing sentence for any thrown value.
 *
 * Server errors (5xx) carry the request id, because "it broke" is not
 * debuggable and "it broke, reference 9f3c…" is one log search away. Anything
 * that is not an ApiError is a bug in our own code, so the user gets a neutral
 * line rather than a stack-trace fragment.
 */
export function describeApiError(error: unknown): string {
    if (error instanceof ApiError) {
        return error.status >= 500 && error.requestId
            ? `${error.message} (reference ${error.requestId})`
            : error.message;
    }
    return "Something went wrong. Please try again.";
}

function extractMessage(detail: ApiErrorDetail, status: number): string {
    if (typeof detail === "string") return detail;
    if (detail && typeof detail === "object") {
        const message = (detail as { message?: unknown }).message;
        if (typeof message === "string") return message;
    }
    return `Request failed with status ${status}`;
}

interface RequestOptions {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    /** Serialised as JSON. Use `formData` instead for uploads. */
    body?: unknown;
    formData?: FormData;
    query?: Record<string, string | number | undefined>;
    signal?: AbortSignal;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
    const url = new URL(`${BASE_URL}${path}`);
    for (const [key, value] of Object.entries(query ?? {})) {
        if (value !== undefined) url.searchParams.set(key, String(value));
    }
    return url.toString();
}

async function request<T>(
    getToken: TokenGetter,
    path: string,
    options: RequestOptions = {},
): Promise<T> {
    const token = await getToken();
    if (!token) {
        // Fail here rather than sending an anonymous request that the API
        // answers with a 401. The distinction matters to the UI: "your session
        // expired, sign in again" is actionable; a bare 401 is not.
        throw new ApiError(401, { error: "not_authenticated" }, null,
            "Not signed in.");
    }

    const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
    };

    let body: BodyInit | undefined;
    if (options.formData) {
        // Deliberately NOT setting Content-Type. The browser must generate it
        // itself, because a multipart body is only parseable with the random
        // `boundary=` parameter that fetch appends. Hardcoding
        // "multipart/form-data" produces a request the server cannot decode.
        body = options.formData;
    } else if (options.body !== undefined) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(options.body);
    }

    let response: Response;
    try {
        response = await fetch(buildUrl(path, options.query), {
            method: options.method ?? "GET",
            headers,
            body,
            signal: options.signal,
            // The API authenticates by header, never by cookie, and its CORS
            // config sets allow_credentials=False. Sending cookies would be
            // rejected by the browser's own preflight check.
            credentials: "omit",
        });
    } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
            throw new ApiAbortError();
        }
        throw new ApiError(0, { error: "network_error" }, null,
            "Could not reach the server. Check your connection.");
    }

    const requestId = response.headers.get("X-Request-ID");

    if (!response.ok) {
        throw new ApiError(response.status, await readErrorDetail(response), requestId);
    }

    // 204 No Content — DELETE endpoints. `.json()` on an empty body throws.
    if (response.status === 204) return undefined as T;

    return (await response.json()) as T;
}

async function readErrorDetail(response: Response): Promise<ApiErrorDetail> {
    try {
        const payload = await response.json();
        // FastAPI wraps everything it raises as {"detail": ...}. Unwrap once so
        // callers match on the shape the backend actually authored.
        return (payload?.detail ?? payload) as ApiErrorDetail;
    } catch {
        // A proxy timeout or a crash before the JSON handler produces HTML or
        // nothing at all. Never let that become an unhandled parse error.
        return { error: "unparseable_response" };
    }
}

// --------------------------------------------------------------------------
// Chat streaming
// --------------------------------------------------------------------------

/**
 * Streams one answer, yielding typed SSE frames as they arrive.
 *
 * Written by hand on fetch + ReadableStream rather than using the platform's
 * EventSource, for two reasons that both disqualify EventSource outright:
 * it can only issue GET requests (the question goes in a POST body), and it
 * cannot set an Authorization header. The remaining option would be putting
 * the token in a query string, where it lands in every access log.
 *
 * TWO TRAPS THIS HANDLES:
 *  1. An SSE `error` frame arrives with HTTP **200** — the stream had already
 *     started, so the status line was long gone. `response.ok` proves nothing
 *     about whether the answer succeeded; only the `done` frame does.
 *  2. A network chunk is not a frame. TCP splits wherever it likes, so a frame
 *     can arrive in three pieces or three frames in one piece. The buffer below
 *     splits on the blank-line delimiter and keeps the remainder.
 */
export async function* streamChat(
    getToken: TokenGetter,
    chatbotId: string,
    payload: ChatRequest,
    signal?: AbortSignal,
): AsyncGenerator<ChatStreamEvent> {
    const token = await getToken();
    if (!token) throw new ApiError(401, { error: "not_authenticated" }, null, "Not signed in.");

    let response: Response;
    try {
        response = await fetch(buildUrl(`/api/bots/${chatbotId}/chat`), {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
                Accept: "text/event-stream",
            },
            body: JSON.stringify(payload),
            signal,
            credentials: "omit",
        });
    } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
            throw new ApiAbortError();
        }
        throw new ApiError(0, { error: "network_error" }, null,
            "Could not reach the server. Check your connection.");
    }

    // Pre-stream failures (401, 403, 429 quota) are real HTTP errors and must
    // be raised as such — they carry the usage numbers the UI needs.
    if (!response.ok) {
        throw new ApiError(
            response.status,
            await readErrorDetail(response),
            response.headers.get("X-Request-ID"),
        );
    }

    if (!response.body) {
        throw new ApiError(0, { error: "no_stream" }, null, "Server sent no response body.");
    }

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += value;

            // "\n\n" is the SSE frame delimiter. Everything after the last one
            // is an incomplete frame and stays in the buffer for the next read.
            let boundary = buffer.indexOf("\n\n");
            while (boundary !== -1) {
                const frame = buffer.slice(0, boundary);
                buffer = buffer.slice(boundary + 2);
                const parsed = parseFrame(frame);
                if (parsed) yield parsed;
                boundary = buffer.indexOf("\n\n");
            }
        }
    } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
            throw new ApiAbortError();
        }
        throw error;
    } finally {
        // Releasing the lock lets the connection be torn down promptly when the
        // consumer breaks out of the loop early (user hit Stop). Without it the
        // socket stays open until GC, and the server keeps generating tokens
        // nobody will read — which still costs money.
        reader.releaseLock();
    }
}

function parseFrame(frame: string): ChatStreamEvent | null {
    let event = "";
    const dataLines: string[] = [];

    for (const line of frame.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
        // ":" comment lines (heartbeats) and unknown fields are ignored, per
        // the SSE spec. A stricter parser would break the first time a proxy
        // injects keep-alives.
    }

    if (!event || dataLines.length === 0) return null;

    let data: unknown;
    try {
        data = JSON.parse(dataLines.join("\n"));
    } catch {
        return null;
    }

    switch (event) {
        case "meta":
        case "token":
        case "done":
        case "error":
            return { event, data } as ChatStreamEvent;
        default:
            // Forward-compatible: a new event type from a newer server is
            // skipped, not fatal.
            return null;
    }
}

// --------------------------------------------------------------------------
// Endpoints
// --------------------------------------------------------------------------

/**
 * Binds a token getter once and returns the typed surface of the API.
 *
 * A factory rather than a module-level singleton because the token getter
 * comes from a React hook and differs per request on the server. A singleton
 * would need mutable global state, which on the server is shared between
 * concurrent users' requests — the classic way one tenant ends up holding
 * another tenant's token.
 */
export function createApiClient(getToken: TokenGetter) {
    return {
        // --- Chatbots ---
        listChatbots: (signal?: AbortSignal) =>
            request<Chatbot[]>(getToken, "/api/bots", { signal }),

        getChatbot: (id: string, signal?: AbortSignal) =>
            request<Chatbot>(getToken, `/api/bots/${id}`, { signal }),

        createChatbot: (payload: ChatbotCreate) =>
            request<Chatbot>(getToken, "/api/bots", { method: "POST", body: payload }),

        updateChatbot: (id: string, payload: ChatbotUpdate) =>
            request<Chatbot>(getToken, `/api/bots/${id}`, {
                method: "PATCH",
                body: payload,
            }),

        deleteChatbot: (id: string) =>
            request<void>(getToken, `/api/bots/${id}`, { method: "DELETE" }),

        /** Note the path: /api/bots/usage is declared BEFORE /api/bots/{id} on
         *  the server, so "usage" is not swallowed as a chatbot id. */
        getUsage: (signal?: AbortSignal) =>
            request<Usage>(getToken, "/api/bots/usage", { signal }),

        getDailyUsage: (days = 30, signal?: AbortSignal) =>
            request<DailyUsage>(getToken, "/api/bots/usage/daily", {
                query: { days },
                signal,
            }),

        getProviders: (signal?: AbortSignal) =>
            request<Providers>(getToken, "/api/bots/providers", { signal }),

        /** Owner-only. The old key stops working on the next widget request. */
        rotateChatbotKey: (id: string) =>
            request<Chatbot>(getToken, `/api/bots/${id}/rotate-key`, {
                method: "POST",
            }),

        /** The org-wide inbox; `chatbotId` narrows it, it never widens scope. */
        listOrgConversations: (
            params?: { chatbotId?: string; limit?: number; offset?: number },
            signal?: AbortSignal,
        ) =>
            request<ConversationSummary[]>(getToken, "/api/conversations", {
                query: {
                    chatbot_id: params?.chatbotId,
                    limit: params?.limit,
                    offset: params?.offset,
                },
                signal,
            }),

        // --- Documents ---
        listDocuments: (chatbotId: string, signal?: AbortSignal) =>
            request<DocumentRecord[]>(
                getToken,
                `/api/bots/${chatbotId}/documents`,
                { signal },
            ),

        /**
         * The field name must be exactly "file" — it is the parameter name in
         * the FastAPI handler, and a mismatch is a 422 that reads like a
         * validation bug rather than a naming one.
         *
         * Re-uploading an identical file returns the EXISTING document, still
         * with HTTP 201, because the server deduplicates on content hash. The
         * UI must therefore key on the returned id, not assume a new row.
         */
        uploadDocument: (chatbotId: string, file: File, signal?: AbortSignal) => {
            const formData = new FormData();
            formData.append("file", file);
            return request<DocumentRecord>(
                getToken,
                `/api/bots/${chatbotId}/documents`,
                { method: "POST", formData, signal },
            );
        },

        deleteDocument: (chatbotId: string, documentId: string) =>
            request<void>(
                getToken,
                `/api/bots/${chatbotId}/documents/${documentId}`,
                { method: "DELETE" },
            ),

        // --- Conversations ---
        listConversations: (
            chatbotId: string,
            params?: { limit?: number; offset?: number },
            signal?: AbortSignal,
        ) =>
            request<Conversation[]>(
                getToken,
                `/api/bots/${chatbotId}/conversations`,
                { query: { limit: params?.limit, offset: params?.offset }, signal },
            ),

        getConversation: (
            chatbotId: string,
            conversationId: string,
            signal?: AbortSignal,
        ) =>
            request<ConversationDetail>(
                getToken,
                `/api/bots/${chatbotId}/conversations/${conversationId}`,
                { signal },
            ),

        deleteConversation: (chatbotId: string, conversationId: string) =>
            request<void>(
                getToken,
                `/api/bots/${chatbotId}/conversations/${conversationId}`,
                { method: "DELETE" },
            ),

        // --- Chat ---
        streamChat: (
            chatbotId: string,
            payload: ChatRequest,
            signal?: AbortSignal,
        ) => streamChat(getToken, chatbotId, payload, signal),

        // --- Billing (Phase 6) ---

        getSubscription: (signal?: AbortSignal) =>
            request<Subscription>(getToken, "/billing/subscription", { signal }),

        /**
         * Starts a Stripe Checkout session and returns its URL.
         *
         * Note what is NOT sent: any org identifier. The server reads the org
         * from the verified Clerk token and puts it in the session's
         * `client_reference_id` itself — that value is the only link between a
         * payment and a tenant, so it must never be client-supplied. Same rule
         * as everywhere else in this file, with money attached.
         *
         * The caller redirects with `window.location.href = url`. Not
         * `router.push`: the URL is on Stripe's domain, and Next's client
         * router only handles in-app routes.
         */
        createCheckout: (plan: PaidPlan) =>
            request<BillingRedirect>(getToken, "/billing/checkout", {
                method: "POST",
                body: { plan },
            }),

        /**
         * Opens Stripe's customer portal — cancel, switch plan, update card,
         * download invoices.
         *
         * Takes no arguments on purpose. There is no customer id to pass; the
         * server reads the authenticated org's own. An endpoint that accepted
         * one would be a lookup tool for other people's invoices.
         *
         * 409 when the org has never paid and therefore has no Stripe customer.
         */
        createPortalSession: () =>
            request<BillingRedirect>(getToken, "/billing/portal", {
                method: "POST",
            }),
    };
}

export type ApiClient = ReturnType<typeof createApiClient>;
