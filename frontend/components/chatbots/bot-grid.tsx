"use client";

import { Bot, Plus, RotateCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { NewBotDialog } from "@/components/chatbots/new-bot-dialog";
import { ActivationChecklist } from "@/components/onboarding/activation-checklist";
import { PageHeader } from "@/components/shell/page-header";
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
import { ApiAbortError, ApiError, describeApiError } from "@/lib/api";
import type { Chatbot, ChatbotCreate, ChatbotStatus } from "@/lib/api-types";
import { isPlanLimitDetail } from "@/lib/api-types";
import { cn } from "@/lib/utils";

/**
 * A bot as the grid holds it. `pending` marks an optimistic row: it exists in
 * the browser only, and has a temporary id the server has never seen — which
 * is why a pending card must not link anywhere.
 */
type GridBot = Chatbot & { pending?: boolean };

type LoadState =
    | { kind: "loading" }
    | { kind: "error"; message: string }
    | { kind: "ready"; bots: GridBot[] };

const SKELETON_COUNT = 3;

export function BotGrid() {
    const api = useApi();
    const router = useRouter();
    const [state, setState] = useState<LoadState>({ kind: "loading" });
    // Bumped by "Try again" to re-run the load effect without duplicating it.
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        api.listChatbots(controller.signal)
            .then((bots) => setState({ kind: "ready", bots }))
            .catch((error: unknown) => {
                if (controller.signal.aborted || error instanceof ApiAbortError) return;
                setState({ kind: "error", message: describeError(error) });
            });

        return () => controller.abort();
    }, [api, attempt]);

    /**
     * Optimistic create: insert → request → replace or roll back.
     *
     * The functional `setState(prev => ...)` form is load-bearing. The request
     * resolves seconds later; by then the user may have created a second bot.
     * Writing from a captured `bots` array would overwrite that second insert
     * with a stale list. The updater always sees the current one.
     */
    const createBot = useCallback(
        async (input: ChatbotCreate) => {
            const tempId = `temp-${crypto.randomUUID()}`;
            const placeholder: GridBot = optimisticBot(tempId, input);

            setState((prev) =>
                prev.kind === "ready"
                    ? { kind: "ready", bots: [placeholder, ...prev.bots] }
                    : prev,
            );

            try {
                const created = await api.createChatbot(input);
                setState((prev) =>
                    prev.kind === "ready"
                        ? {
                              kind: "ready",
                              bots: prev.bots.map((bot) =>
                                  bot.id === tempId ? created : bot,
                              ),
                          }
                        : prev,
                );
                // PHASE4 4.1 "done when": land on the new bot. Straight to
                // Sources, because the only useful next step for an empty bot
                // is giving it a document.
                router.push(`/dashboard/bots/${created.id}/sources`);
            } catch (error) {
                setState((prev) =>
                    prev.kind === "ready"
                        ? { kind: "ready", bots: prev.bots.filter((bot) => bot.id !== tempId) }
                        : prev,
                );
                // Never a silent rollback: a card that appears and quietly
                // disappears looks like a glitch, not a failure.
                toast.add({
                    type: "error",
                    title: `Couldn't create “${input.name}”`,
                    description: describeError(error),
                });
            }
        },
        [api, router],
    );

    const bots = state.kind === "ready" ? state.bots : [];
    const existingNames = bots.map((bot) => bot.name);
    const showHeaderAction = state.kind === "ready" && bots.length > 0;

    return (
        <>
            <PageHeader
                title="Chatbots"
                description="Each chatbot answers only from the documents you give it."
                actions={
                    showHeaderAction ? (
                        <NewBotDialog onCreate={createBot} existingNames={existingNames} />
                    ) : undefined
                }
            />

            {/* Real bots only: an optimistic placeholder would tick step 1
                before the server has agreed the bot exists. */}
            {state.kind === "ready" && (
                <ActivationChecklist bots={bots.filter((bot) => !bot.pending)} />
            )}

            {state.kind === "loading" && <GridSkeleton />}

            {state.kind === "error" && (
                <Empty className="border border-dashed border-border bg-surface py-16">
                    <EmptyHeader>
                        <EmptyTitle>Couldn&apos;t load your chatbots</EmptyTitle>
                        <EmptyDescription>{state.message}</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                        <Button
                            variant="outline"
                            onClick={() => {
                                setState({ kind: "loading" });
                                setAttempt((n) => n + 1);
                            }}
                        >
                            <RotateCw strokeWidth={1.5} aria-hidden />
                            Try again
                        </Button>
                    </EmptyContent>
                </Empty>
            )}

            {state.kind === "ready" && bots.length === 0 && (
                <FirstRun onCreate={createBot} />
            )}

            {state.kind === "ready" && bots.length > 0 && (
                <ul
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
                    aria-label="Your chatbots"
                >
                    {bots.map((bot) => (
                        <li key={bot.id}>
                            <BotCard bot={bot} />
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}

// --------------------------------------------------------------------------
// Pieces
// --------------------------------------------------------------------------

const STATUS_LABEL: Record<ChatbotStatus, string> = {
    draft: "Needs a document",
    ready: "Ready",
    disabled: "Disabled",
};

const STATUS_DOT: Record<ChatbotStatus, string> = {
    draft: "bg-warning",
    ready: "bg-success",
    disabled: "bg-text-tertiary",
};

function BotCard({ bot }: { bot: GridBot }) {
    const body = (
        <>
            <div className="flex items-start justify-between gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-elevated text-text-secondary">
                    <Bot strokeWidth={1.5} className="size-4" aria-hidden />
                </span>
                <StatusBadge status={bot.status} pending={bot.pending} />
            </div>

            <div className="flex min-w-0 flex-col gap-1">
                {/* h2: the page's h1 is "Chatbots", each card is a section
                    under it. Keeps the heading outline valid for screen-reader
                    users who navigate by headings. */}
                <h2 className="truncate text-md font-medium text-text-primary">
                    {bot.name}
                </h2>
                <p className="line-clamp-2 min-h-10 text-sm text-text-secondary">
                    {bot.system_prompt ?? "Default grounded assistant."}
                </p>
            </div>

            <p className="text-xs text-text-tertiary">
                {bot.pending ? "Creating…" : `Created ${formatDate(bot.created_at)}`}
            </p>
        </>
    );

    const cardClass =
        "flex h-full flex-col gap-4 rounded-lg bg-surface p-4 transition-colors duration-150 ease-swift";

    if (bot.pending) {
        // aria-busy tells assistive tech this item is still being produced.
        // Opacity, not a spinner: the card is already the right shape, it is
        // just not real yet.
        return (
            <div className={cn(cardClass, "opacity-60")} aria-busy="true">
                {body}
            </div>
        );
    }

    return (
        <Link
            href={`/dashboard/bots/${bot.id}/sources`}
            className={cn(
                cardClass,
                "outline-none hover:bg-elevated focus-visible:ring-3 focus-visible:ring-ring/50",
            )}
        >
            {body}
        </Link>
    );
}

function StatusBadge({ status, pending }: { status: ChatbotStatus; pending?: boolean }) {
    return (
        <span className="flex items-center gap-1.5 text-xs text-text-secondary">
            {/* The dot is decoration; the text carries the meaning, so colour
                is never the only signal (WCAG 1.4.1). */}
            <span
                className={cn(
                    "size-1.5 rounded-full",
                    pending ? "bg-text-tertiary" : STATUS_DOT[status],
                )}
                aria-hidden
            />
            {pending ? "Saving" : STATUS_LABEL[status]}
        </span>
    );
}

function GridSkeleton() {
    // Same grid and card height as the real thing, so nothing jumps when the
    // data lands. Hidden from screen readers: grey boxes carry no meaning.
    return (
        <div
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
            aria-hidden
        >
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
                <div key={index} className="flex flex-col gap-4 rounded-lg bg-surface p-4">
                    <Skeleton className="size-8 rounded-md" />
                    <div className="flex flex-col gap-2">
                        <Skeleton className="h-5 w-2/3" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-4/5" />
                    </div>
                    <Skeleton className="h-3 w-24" />
                </div>
            ))}
        </div>
    );
}

/**
 * First-run screen. Not a blank page and not "No data": it names the three
 * steps of the whole product so a first-time user knows what they are about
 * to do and that it takes about a minute.
 */
function FirstRun({ onCreate }: { onCreate: (input: ChatbotCreate) => void }) {
    return (
        <Empty className="bg-surface py-16">
            <EmptyHeader>
                <EmptyMedia variant="icon">
                    <Bot strokeWidth={1.5} aria-hidden />
                </EmptyMedia>
                <EmptyTitle className="text-md">Create your first chatbot</EmptyTitle>
                <EmptyDescription>
                    Name it, upload a PDF, and ask it a question. It answers only
                    from your documents and shows where each answer came from.
                </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
                <NewBotDialog
                    onCreate={onCreate}
                    existingNames={[]}
                    trigger={
                        <Button size="lg">
                            <Plus strokeWidth={1.5} aria-hidden />
                            Create a chatbot
                        </Button>
                    }
                />
                <ol className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-text-tertiary">
                    <li>1. Name your bot</li>
                    <li>2. Upload a document</li>
                    <li>3. Ask a question</li>
                </ol>
            </EmptyContent>
        </Empty>
    );
}

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

function optimisticBot(tempId: string, input: ChatbotCreate): GridBot {
    // Only the fields the card renders matter; the rest are placeholders that
    // the server's response replaces wholesale a moment later.
    return {
        id: tempId,
        name: input.name,
        system_prompt: input.system_prompt ?? null,
        model_overrides: {},
        embedding_model: "",
        dimension: 0,
        status: "draft",
        public_key: "",
        widget_settings: {
            greeting: "",
            launcher_label: "",
            accent: "",
            position: "right",
            suggested_questions: [],
            allowed_domains: [],
            show_branding: true,
        },
        created_at: new Date().toISOString(),
        pending: true,
    };
}

function describeError(error: unknown): string {
    if (error instanceof ApiError) {
        if (isPlanLimitDetail(error.detail)) {
            // The chatbot cap's 429 carries the whole usage snapshot; the
            // per-resource shape carries `limit`. Accept either.
            const limit =
                "usage" in error.detail ? error.detail.usage.chatbots_limit : error.detail.limit;
            return `Your plan allows ${limit} chatbot${limit === 1 ? "" : "s"}. Delete one or upgrade under Billing.`;
        }
    }
    return describeApiError(error);
}

const DATE_FORMAT = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
});

function formatDate(iso: string): string {
    return DATE_FORMAT.format(new Date(iso));
}
