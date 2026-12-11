"use client";

import { ArrowUp, Gauge, Info, MessageSquarePlus, Square, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { AnswerText } from "@/components/playground/answer-text";
import { CitationChips } from "@/components/playground/citation-chips";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useApi } from "@/hooks/use-api";
import { ApiAbortError, ApiError, describeApiError } from "@/lib/api";
import type { Citation } from "@/lib/api-types";
import { isPlanLimitDetail, isRateLimitedDetail } from "@/lib/api-types";
import { numberCitations, parseAnswer } from "@/lib/citations";

type AssistantStatus = "streaming" | "done" | "error" | "stopped";

interface ChatMessage {
    id: string;
    role: "user" | "assistant";
    content: string;
    /** Assistant only. */
    status?: AssistantStatus;
    citations?: Citation[];
    /** The model declined because retrieval found nothing relevant. */
    refused?: boolean;
    error?: string;
    /** Set when the monthly message cap refused this question. Rendered as a
     *  calm upgrade card, not an error: nothing is broken. */
    limit?: { used: number; limit: number };
    latencyMs?: number;
    ttftMs?: number;
}

/** Within this many px of the bottom counts as "following the answer". */
const STICK_THRESHOLD_PX = 48;

/**
 * The playground: ask the bot a question, watch a cited answer stream in.
 *
 * Each SSE `token` frame appends to the last message, so the answer appears
 * as it is generated. The order of frames on the wire is
 * meta → token* → (done | error), and each one maps to one state change:
 *   meta  → remember the conversation id (follow-ups stay in one thread)
 *   token → append text
 *   done  → attach citations, timing, the "refused" flag
 *   error → show the server's message on that answer
 */
export function ChatPanel({ chatbotId }: { chatbotId: string }) {
    const api = useApi();
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [draft, setDraft] = useState("");
    const [streaming, setStreaming] = useState(false);
    const [conversationId, setConversationId] = useState<string | undefined>();

    const abortRef = useRef<AbortController | null>(null);
    const logRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    // A ref, not state: it changes on every scroll event and nothing renders
    // from it. State would re-render the whole log 60 times a second.
    const stickToBottom = useRef(true);

    // Leaving the page mid-answer stops the stream. Without this the request
    // keeps running in the background and the server keeps generating —
    // and billing — tokens no one will see.
    useEffect(() => () => abortRef.current?.abort(), []);

    // useLayoutEffect, not useEffect: scroll BEFORE the browser paints the new
    // token, otherwise each token is painted one line below the fold and then
    // jumps into view — a visible shimmer on every frame.
    useLayoutEffect(() => {
        const log = logRef.current;
        if (log && stickToBottom.current) log.scrollTop = log.scrollHeight;
    }, [messages]);

    function patch(id: string, update: (message: ChatMessage) => ChatMessage) {
        // Functional form: tokens arrive faster than React renders, and each
        // must append to the LATEST text, not to a stale copy captured when
        // this function was created.
        setMessages((prev) => prev.map((m) => (m.id === id ? update(m) : m)));
    }

    async function send(rawQuestion: string) {
        const question = rawQuestion.trim();
        if (!question || streaming) return;

        const assistantId = crypto.randomUUID();
        setMessages((prev) => [
            ...prev,
            { id: crypto.randomUUID(), role: "user", content: question },
            { id: assistantId, role: "assistant", content: "", status: "streaming", citations: [] },
        ]);
        setDraft("");
        setStreaming(true);
        stickToBottom.current = true;

        const controller = new AbortController();
        abortRef.current = controller;
        let finished = false;

        try {
            const stream = api.streamChat(
                chatbotId,
                {
                    question,
                    conversation_id: conversationId,
                    // The idempotency key. If this exact request is retried
                    // after a dropped connection, the server replays the
                    // stored answer instead of generating (and charging for)
                    // a second one.
                    client_message_id: assistantId,
                },
                controller.signal,
            );

            for await (const frame of stream) {
                switch (frame.event) {
                    case "meta":
                        setConversationId(frame.data.conversation_id);
                        break;
                    case "token":
                        patch(assistantId, (m) => ({ ...m, content: m.content + frame.data.text }));
                        break;
                    case "done":
                        finished = true;
                        setConversationId(frame.data.conversation_id);
                        patch(assistantId, (m) => ({
                            ...m,
                            status: "done",
                            citations: frame.data.citations,
                            refused: frame.data.refused ?? false,
                            latencyMs: frame.data.latency_ms,
                            ttftMs: frame.data.ttft_ms,
                        }));
                        break;
                    case "error":
                        // Arrives with HTTP 200 — the stream had already
                        // started. Only this frame says the answer failed.
                        finished = true;
                        patch(assistantId, (m) => ({
                            ...m,
                            status: "error",
                            error: frame.data.message,
                        }));
                        break;
                }
            }

            if (!finished) {
                // The socket closed with neither `done` nor `error`: a proxy
                // timeout or a dropped connection. Say so rather than leaving
                // a half answer that looks complete.
                patch(assistantId, (m) => ({
                    ...m,
                    status: "error",
                    error: "The connection closed before the answer finished.",
                }));
            }
        } catch (error) {
            if (error instanceof ApiAbortError) {
                patch(assistantId, (m) => ({ ...m, status: "stopped" }));
            } else if (
                error instanceof ApiError &&
                isPlanLimitDetail(error.detail) &&
                "usage" in error.detail
            ) {
                const { messages_used, messages_limit } = error.detail.usage;
                patch(assistantId, (m) => ({
                    ...m,
                    status: "error",
                    limit: { used: messages_used, limit: messages_limit },
                }));
            } else {
                patch(assistantId, (m) => ({
                    ...m,
                    status: "error",
                    error: chatErrorMessage(error),
                }));
            }
        } finally {
            abortRef.current = null;
            setStreaming(false);
            inputRef.current?.focus();
        }
    }

    function stop() {
        abortRef.current?.abort();
    }

    function newConversation() {
        stop();
        setMessages([]);
        setConversationId(undefined);
        inputRef.current?.focus();
    }

    function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
        // isComposing: while typing Japanese/Chinese/Korean, Enter CONFIRMS
        // the character being composed. Sending on that Enter would submit
        // half a word.
        if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
        // Enter or ⌘/Ctrl+Enter sends; Shift+Enter is a newline.
        if (event.shiftKey && !(event.metaKey || event.ctrlKey)) return;
        event.preventDefault();
        void send(draft);
    }

    function handleScroll() {
        const log = logRef.current;
        if (!log) return;
        const distance = log.scrollHeight - log.scrollTop - log.clientHeight;
        // Scrolling up to re-read pauses auto-follow; scrolling back down
        // resumes it. Yanking someone to the bottom mid-read is the most
        // common complaint about streaming chat UIs.
        stickToBottom.current = distance < STICK_THRESHOLD_PX;
    }

    return (
        <div className="flex h-[min(72dvh,760px)] min-h-96 flex-col overflow-hidden rounded-lg bg-surface">
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
                <p className="text-xs text-text-tertiary">
                    Test your bot here. Playground messages count toward your monthly quota.
                </p>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={newConversation}
                    disabled={messages.length === 0}
                    className="min-h-11 shrink-0 sm:min-h-7"
                >
                    <MessageSquarePlus strokeWidth={1.5} aria-hidden />
                    New chat
                </Button>
            </div>

            <div
                ref={logRef}
                onScroll={handleScroll}
                role="log"
                aria-label="Conversation"
                // aria-busy while streaming: screen readers wait and read the
                // finished answer once, instead of announcing every token.
                aria-busy={streaming}
                className="flex-1 overflow-y-auto px-4 py-6"
            >
                {messages.length === 0 ? (
                    <EmptyConversation chatbotId={chatbotId} />
                ) : (
                    <ol className="mx-auto flex max-w-3xl flex-col gap-6">
                        {messages.map((message) => (
                            <li key={message.id}>
                                {message.role === "user" ? (
                                    <UserBubble content={message.content} />
                                ) : (
                                    <AssistantMessage message={message} chatbotId={chatbotId} />
                                )}
                            </li>
                        ))}
                    </ol>
                )}
            </div>

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    void send(draft);
                }}
                className="border-t border-border p-3"
            >
                <div className="mx-auto flex max-w-3xl items-end gap-2">
                    <label htmlFor="playground-input" className="sr-only">
                        Ask a question
                    </label>
                    <Textarea
                        id="playground-input"
                        ref={inputRef}
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Ask something your documents can answer…"
                        rows={1}
                        className="max-h-40 min-h-11 resize-none bg-background"
                        autoFocus
                    />
                    {streaming ? (
                        <Button
                            type="button"
                            variant="outline"
                            size="icon-lg"
                            onClick={stop}
                            aria-label="Stop generating"
                            className="size-11 shrink-0"
                        >
                            <Square strokeWidth={1.5} className="fill-current" aria-hidden />
                        </Button>
                    ) : (
                        <Button
                            type="submit"
                            size="icon-lg"
                            disabled={!draft.trim()}
                            aria-label="Send"
                            className="size-11 shrink-0"
                        >
                            <ArrowUp strokeWidth={1.5} aria-hidden />
                        </Button>
                    )}
                </div>
                <p className="mx-auto mt-1.5 max-w-3xl text-xs text-text-tertiary">
                    Enter to send · Shift+Enter for a new line
                </p>
            </form>
        </div>
    );
}

// --------------------------------------------------------------------------
// Pieces
// --------------------------------------------------------------------------

function UserBubble({ content }: { content: string }) {
    return (
        <div className="flex justify-end">
            <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-lg bg-elevated px-3 py-2 text-base text-text-primary">
                {content}
            </p>
        </div>
    );
}

function AssistantMessage({ message, chatbotId }: { message: ChatMessage; chatbotId: string }) {
    const { status, content } = message;
    const waitingForFirstToken = status === "streaming" && content.length === 0;
    // Parsed once per render and shared: the superscripts in the text and the
    // numbers on the chips must come from the same pass to agree.
    const parsed = parseAnswer(content, status === "streaming");
    const citations = numberCitations(message.citations ?? [], parsed.labels);

    if (message.limit) return <LimitReached {...message.limit} />;

    return (
        <div className="flex flex-col gap-3">
            {waitingForFirstToken ? (
                <p className="text-sm text-text-tertiary motion-safe:animate-pulse">
                    Searching your documents…
                </p>
            ) : (
                content && <AnswerText parsed={parsed} streaming={status === "streaming"} />
            )}

            {message.refused && (
                // A refusal is the bot working correctly, not failing. Calm
                // styling and a next step — never error red.
                <p className="flex items-start gap-2 rounded-md bg-elevated px-3 py-2 text-sm text-text-secondary">
                    <Info strokeWidth={1.5} className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span>
                        Not covered by your documents, so the bot didn&apos;t guess.{" "}
                        <Link
                            href={`/dashboard/bots/${chatbotId}/sources`}
                            className="text-accent-solid underline-offset-4 hover:underline"
                        >
                            Add a source
                        </Link>{" "}
                        that answers it.
                    </span>
                </p>
            )}

            {status === "error" && (
                <p role="alert" className="flex items-start gap-2 text-sm text-error">
                    <TriangleAlert strokeWidth={1.5} className="mt-0.5 size-4 shrink-0" aria-hidden />
                    {message.error}
                </p>
            )}

            {status === "stopped" && (
                <p className="text-xs text-text-tertiary">Stopped.</p>
            )}

            {status === "done" && !message.refused && (
                <CitationChips citations={citations} />
            )}

            {status === "done" && message.latencyMs !== undefined && (
                <p className="tabular font-mono text-xs text-text-tertiary">
                    {formatMs(message.latencyMs)}
                    {message.ttftMs !== undefined && ` · first token ${formatMs(message.ttftMs)}`}
                </p>
            )}
        </div>
    );
}

/**
 * The monthly cap, as a plan state rather than a failure (PHASE4 4.6).
 *
 * A raw 429 reads as "the product broke". This says what happened, when it
 * resets, and offers the one action that fixes it today. Accent styling, not
 * error red: the system is working exactly as sold.
 */
function LimitReached({ used, limit }: { used: number; limit: number }) {
    return (
        <div className="flex flex-col gap-3 rounded-lg bg-accent-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
                <Gauge strokeWidth={1.5} className="mt-0.5 size-5 shrink-0 text-accent-solid" aria-hidden />
                <div className="flex flex-col gap-0.5">
                    <p className="text-sm font-medium text-text-primary">
                        You&apos;ve used all {limit.toLocaleString()} messages this month
                    </p>
                    <p className="text-sm text-text-secondary">
                        Your bots will answer again on the 1st. Upgrade to keep them answering today.
                        <span className="sr-only"> {used.toLocaleString()} used.</span>
                    </p>
                </div>
            </div>
            <Button nativeButton={false} render={<Link href="/dashboard/billing" />} className="min-h-11 shrink-0 sm:min-h-8">
                See plans
            </Button>
        </div>
    );
}

function EmptyConversation({ chatbotId }: { chatbotId: string }) {
    return (
        <div className="mx-auto flex h-full max-w-sm flex-col items-center justify-center gap-2 text-center">
            <p className="text-md font-medium text-text-primary">Ask your bot anything</p>
            <p className="text-sm text-text-secondary">
                Answers come only from the documents on the{" "}
                <Link
                    href={`/dashboard/bots/${chatbotId}/sources`}
                    className="text-accent-solid underline-offset-4 hover:underline"
                >
                    Sources
                </Link>{" "}
                tab, with a citation for each one.
            </p>
        </div>
    );
}

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

function chatErrorMessage(error: unknown): string {
    if (error instanceof ApiError) {
        // Three different 429s, three different instructions to the user.
        if (isPlanLimitDetail(error.detail) && "usage" in error.detail) {
            const { messages_used, messages_limit } = error.detail.usage;
            return `You've used ${messages_used} of ${messages_limit} messages this month. Upgrade under Billing, or wait for next month's reset.`;
        }
        if (isRateLimitedDetail(error.detail)) {
            return "Too many messages at once. Wait a few seconds and try again.";
        }
    }
    return describeApiError(error);
}

function formatMs(ms: number): string {
    return ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`;
}
