"use client";

import {
    ArrowLeft,
    Globe,
    MessagesSquare,
    RotateCw,
    TerminalSquare,
    Trash2,
    User,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { AnswerText } from "@/components/playground/answer-text";
import { CitationChips } from "@/components/playground/citation-chips";
import { Button } from "@/components/ui/button";
import {
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { ApiAbortError, describeApiError } from "@/lib/api";
import type {
    Channel,
    Chatbot,
    ConversationDetail,
    ConversationSummary,
    Message,
} from "@/lib/api-types";
import { numberCitations, parseAnswer } from "@/lib/citations";
import { formatDateTime, formatMs, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Matches the backend's DEFAULT_PAGE_SIZE. A full page means "maybe more". */
const PAGE_SIZE = 50;

type ListState =
    | { kind: "loading" }
    | { kind: "error"; message: string }
    | { kind: "ready"; rows: ConversationSummary[]; hasMore: boolean };

type ThreadState =
    | { kind: "idle" }
    | { kind: "loading"; id: string }
    | { kind: "error"; id: string; message: string }
    | { kind: "ready"; thread: ConversationDetail };

/**
 * The conversations inbox (PHASE4 4.4): every thread, from the widget and
 * the playground, with the sources and latency behind each answer.
 *
 * Master-detail. On wide screens the list and the open thread sit side by
 * side, so you can move through threads without losing your place. Below
 * `lg` they stack: the list, then the thread with a back button. A thread
 * squeezed into half a phone screen is unreadable.
 *
 * `fixedBotId` is the per-bot tab's mode: the bot filter is pinned and
 * hidden, because the tab bar above already says which bot this is.
 */
export function ConversationInbox({ fixedBotId }: { fixedBotId?: string }) {
    const api = useApi();
    const [bots, setBots] = useState<Chatbot[] | null>(null);
    const [botFilter, setBotFilter] = useState<string>(fixedBotId ?? "");
    const [list, setList] = useState<ListState>({ kind: "loading" });
    const [thread, setThread] = useState<ThreadState>({ kind: "idle" });
    const [attempt, setAttempt] = useState(0);

    // The bot list feeds the filter dropdown only, so a failure here is not
    // worth an error screen: the inbox still works, unfiltered.
    useEffect(() => {
        if (fixedBotId) return;
        const controller = new AbortController();
        api.listChatbots(controller.signal)
            .then(setBots)
            .catch(() => setBots([]));
        return () => controller.abort();
    }, [api, fixedBotId]);

    useEffect(() => {
        const controller = new AbortController();
        api.listOrgConversations(
            { chatbotId: botFilter || undefined, limit: PAGE_SIZE },
            controller.signal,
        )
            .then((rows) =>
                setList({ kind: "ready", rows, hasMore: rows.length === PAGE_SIZE }),
            )
            .catch((error: unknown) => {
                if (controller.signal.aborted || error instanceof ApiAbortError) return;
                setList({ kind: "error", message: describeApiError(error) });
            });
        return () => controller.abort();
    }, [api, botFilter, attempt]);

    function changeFilter(value: string) {
        setBotFilter(value);
        setList({ kind: "loading" });
        setThread({ kind: "idle" });
    }

    const loadMore = useCallback(async () => {
        if (list.kind !== "ready") return;
        try {
            const next = await api.listOrgConversations({
                chatbotId: botFilter || undefined,
                limit: PAGE_SIZE,
                offset: list.rows.length,
            });
            setList((prev) =>
                prev.kind === "ready"
                    ? {
                          kind: "ready",
                          // Offset pagination can repeat a row if a new
                          // message reorders the list between pages; drop
                          // the duplicate rather than render it twice.
                          rows: [
                              ...prev.rows,
                              ...next.filter((row) => !prev.rows.some((r) => r.id === row.id)),
                          ],
                          hasMore: next.length === PAGE_SIZE,
                      }
                    : prev,
            );
        } catch (error) {
            toast.add({ type: "error", title: "Couldn't load more", description: describeApiError(error) });
        }
    }, [api, botFilter, list]);

    const openThread = useCallback(
        async (row: ConversationSummary) => {
            setThread({ kind: "loading", id: row.id });
            try {
                const detail = await api.getConversation(row.chatbot_id, row.id);
                setThread({ kind: "ready", thread: detail });
            } catch (error) {
                setThread({ kind: "error", id: row.id, message: describeApiError(error) });
            }
        },
        [api],
    );

    const deleteThread = useCallback(
        async (detail: ConversationDetail) => {
            // Optimistic: the row disappears now and comes back if the server
            // says no. Deleting is rare and almost always succeeds, so making
            // the user wait for a round trip to see it gone is the slower UX.
            const snapshot = list;
            setList((prev) =>
                prev.kind === "ready"
                    ? { ...prev, rows: prev.rows.filter((r) => r.id !== detail.id) }
                    : prev,
            );
            setThread({ kind: "idle" });
            try {
                await api.deleteConversation(detail.chatbot_id, detail.id);
                toast.add({ type: "success", title: "Conversation deleted" });
            } catch (error) {
                setList(snapshot);
                toast.add({
                    type: "error",
                    title: "Couldn't delete the conversation",
                    description: describeApiError(error),
                });
            }
        },
        [api, list],
    );

    const selectedId =
        thread.kind === "ready" ? thread.thread.id : thread.kind === "idle" ? null : thread.id;

    return (
        <div className="flex flex-col gap-4">
            {!fixedBotId && (
                <BotFilter bots={bots} value={botFilter} onChange={changeFilter} />
            )}

            {list.kind === "loading" && <ListSkeleton />}

            {list.kind === "error" && (
                <Empty className="border border-dashed border-border bg-surface py-16">
                    <EmptyHeader>
                        <EmptyTitle>Couldn&apos;t load conversations</EmptyTitle>
                        <EmptyDescription>{list.message}</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <Button
                            variant="outline"
                            onClick={() => {
                                setList({ kind: "loading" });
                                setAttempt((n) => n + 1);
                            }}
                        >
                            <RotateCw strokeWidth={1.5} aria-hidden />
                            Try again
                        </Button>
                    </EmptyContent>
                </Empty>
            )}

            {list.kind === "ready" && list.rows.length === 0 && (
                <NoConversations botId={fixedBotId ?? (botFilter || undefined)} />
            )}

            {list.kind === "ready" && list.rows.length > 0 && (
                <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                    <section
                        aria-label="Conversation list"
                        className={cn(
                            "flex min-w-0 flex-col gap-3",
                            // Stacked layout: the list hides while a thread is open.
                            thread.kind !== "idle" && "hidden lg:flex",
                        )}
                    >
                        <ul className="flex flex-col gap-1">
                            {list.rows.map((row) => (
                                <li key={row.id}>
                                    <ConversationRow
                                        row={row}
                                        selected={row.id === selectedId}
                                        showBot={!fixedBotId}
                                        onOpen={() => void openThread(row)}
                                    />
                                </li>
                            ))}
                        </ul>
                        {list.hasMore && (
                            <Button variant="outline" onClick={() => void loadMore()} className="self-center">
                                Load older conversations
                            </Button>
                        )}
                    </section>

                    <section
                        aria-label="Conversation transcript"
                        className={cn(
                            "min-w-0",
                            thread.kind === "idle" && "hidden lg:block",
                        )}
                    >
                        <ThreadPane
                            state={thread}
                            onBack={() => setThread({ kind: "idle" })}
                            onDelete={(detail) => void deleteThread(detail)}
                        />
                    </section>
                </div>
            )}
        </div>
    );
}

// --------------------------------------------------------------------------
// Pieces
// --------------------------------------------------------------------------

function BotFilter({
    bots,
    value,
    onChange,
}: {
    bots: Chatbot[] | null;
    value: string;
    onChange: (value: string) => void;
}) {
    // A native <select>: keyboard, screen-reader and mobile pickers all work
    // with no extra code. A custom listbox would have to re-earn every one.
    return (
        <div className="flex items-center gap-2">
            <label htmlFor="bot-filter" className="text-sm text-text-secondary">
                Chatbot
            </label>
            <select
                id="bot-filter"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                disabled={bots === null}
                className="min-h-11 rounded-md border border-input bg-surface px-3 text-sm text-text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-9"
            >
                <option value="">All chatbots</option>
                {bots?.map((bot) => (
                    <option key={bot.id} value={bot.id}>
                        {bot.name}
                    </option>
                ))}
            </select>
        </div>
    );
}

const CHANNEL: Record<Channel, { label: string; icon: typeof Globe }> = {
    widget: { label: "Website", icon: Globe },
    playground: { label: "Playground", icon: TerminalSquare },
};

function ConversationRow({
    row,
    selected,
    showBot,
    onOpen,
}: {
    row: ConversationSummary;
    selected: boolean;
    showBot: boolean;
    onOpen: () => void;
}) {
    const channel = CHANNEL[row.channel];
    return (
        <button
            type="button"
            onClick={onOpen}
            aria-current={selected ? "true" : undefined}
            className={cn(
                "flex w-full min-w-0 flex-col gap-1.5 rounded-lg px-3 py-2.5 text-left outline-none transition-colors duration-150 ease-swift focus-visible:ring-3 focus-visible:ring-ring/50",
                selected ? "bg-accent-subtle" : "bg-surface hover:bg-elevated",
            )}
        >
            <span className="line-clamp-2 text-sm text-text-primary">
                {row.preview ?? "No question recorded"}
            </span>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-text-tertiary">
                <span className="flex items-center gap-1">
                    <channel.icon strokeWidth={1.5} className="size-3" aria-hidden />
                    {channel.label}
                </span>
                {showBot && <span className="truncate">· {row.chatbot_name}</span>}
                <span className="tabular">· {row.message_count} messages</span>
                <span className="ml-auto">
                    <time dateTime={row.last_message_at} title={formatDateTime(row.last_message_at)}>
                        {formatRelative(row.last_message_at)}
                    </time>
                </span>
            </span>
        </button>
    );
}

function ThreadPane({
    state,
    onBack,
    onDelete,
}: {
    state: ThreadState;
    onBack: () => void;
    onDelete: (detail: ConversationDetail) => void;
}) {
    if (state.kind === "idle") {
        return (
            <div className="flex h-full min-h-64 items-center justify-center rounded-lg border border-dashed border-border p-8 text-center text-sm text-text-tertiary">
                Pick a conversation to read the full transcript, with the sources behind each answer.
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4 rounded-lg bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
                <Button variant="ghost" size="sm" onClick={onBack} className="min-h-11 lg:hidden">
                    <ArrowLeft strokeWidth={1.5} aria-hidden />
                    All conversations
                </Button>
                {state.kind === "ready" && (
                    <>
                        <p className="hidden text-xs text-text-tertiary lg:block">
                            Started {formatDateTime(state.thread.started_at)} ·{" "}
                            {CHANNEL[state.thread.channel].label}
                        </p>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onDelete(state.thread)}
                            className="min-h-11 text-text-secondary hover:text-error sm:min-h-8"
                        >
                            <Trash2 strokeWidth={1.5} aria-hidden />
                            Delete
                        </Button>
                    </>
                )}
            </div>

            {state.kind === "loading" && <ThreadSkeleton />}

            {state.kind === "error" && (
                <p role="alert" className="text-sm text-error">
                    {state.message}
                </p>
            )}

            {state.kind === "ready" && (
                <ol className="flex flex-col gap-5" aria-label="Messages">
                    {state.thread.messages.map((message) => (
                        <li key={message.id}>
                            <TranscriptMessage message={message} />
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );
}

function TranscriptMessage({ message }: { message: Message }) {
    if (message.role === "user") {
        return (
            <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-elevated text-text-secondary">
                    <User strokeWidth={1.5} className="size-3.5" aria-hidden />
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="text-xs text-text-tertiary">
                        Visitor · <time dateTime={message.created_at}>{formatDateTime(message.created_at)}</time>
                    </p>
                    <p className="whitespace-pre-wrap break-words text-base text-text-primary">{message.content}</p>
                </div>
            </div>
        );
    }

    const parsed = parseAnswer(message.content);
    const citations = numberCitations(message.citations ?? [], parsed.labels);
    const stats = [
        message.latency_ms !== null && formatMs(message.latency_ms),
        message.tokens_in !== null && `${message.tokens_in.toLocaleString()} tokens in`,
        message.tokens_out !== null && `${message.tokens_out.toLocaleString()} out`,
    ].filter(Boolean);

    return (
        <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-accent-solid">
                <MessagesSquare strokeWidth={1.5} className="size-3.5" aria-hidden />
            </span>
            <div className="flex min-w-0 flex-col gap-2">
                <p className="text-xs text-text-tertiary">Bot</p>
                <AnswerText parsed={parsed} />
                <CitationChips citations={citations} />
                {stats.length > 0 && (
                    <p className="tabular font-mono text-xs text-text-tertiary">{stats.join(" · ")}</p>
                )}
            </div>
        </div>
    );
}

function NoConversations({ botId }: { botId?: string }) {
    return (
        <Empty className="border border-dashed border-border bg-surface py-16">
            <EmptyHeader>
                <EmptyMedia variant="icon">
                    <MessagesSquare strokeWidth={1.5} aria-hidden />
                </EmptyMedia>
                <EmptyTitle>No conversations yet</EmptyTitle>
                <EmptyDescription>
                    Every question asked in the playground or on your website lands here, with the
                    sources behind each answer. Ask your bot something to see the first one.
                </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
                <Button
                    nativeButton={false}
                    render={<Link href={botId ? `/dashboard/bots/${botId}/playground` : "/dashboard"} />}
                >
                    {botId ? "Open the playground" : "Go to your chatbots"}
                </Button>
            </EmptyContent>
        </Empty>
    );
}

function ListSkeleton() {
    return (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" aria-hidden>
            <div className="flex flex-col gap-1">
                {Array.from({ length: 5 }, (_, i) => (
                    <div key={i} className="flex flex-col gap-2 rounded-lg bg-surface px-3 py-3">
                        <Skeleton className="h-4 w-4/5" />
                        <Skeleton className="h-3 w-1/2" />
                    </div>
                ))}
            </div>
            <Skeleton className="hidden h-80 rounded-lg lg:block" />
        </div>
    );
}

function ThreadSkeleton() {
    return (
        <div className="flex flex-col gap-5" aria-hidden>
            {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="flex gap-2.5">
                    <Skeleton className="size-6 rounded-full" />
                    <div className="flex flex-1 flex-col gap-2">
                        <Skeleton className="h-3 w-24" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                    </div>
                </div>
            ))}
        </div>
    );
}
