"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useApi } from "@/hooks/use-api";
import type { Chatbot } from "@/lib/api-types";
import { cn } from "@/lib/utils";

interface Step {
    title: string;
    /** What finishing this step gets you, not how to click through it. */
    body: string;
    done: boolean;
    action?: { label: string; href: string };
}

/**
 * First-run activation checklist (PHASE4 4.7): create a bot, upload a
 * document, send a test message.
 *
 * Each step's state is DERIVED from real data, never stored as "the user
 * clicked step 2". A stored flag goes stale: delete your only document and a
 * stored checklist would still say you're set up. Derived state is always
 * the truth, and needs no backend table.
 *
 * Exactly one step is "current" at a time, and it is the only one with a
 * button: a checklist with three equally loud buttons is a menu, not a path.
 * The whole card disappears once everything is done, because a finished
 * checklist on every visit is clutter.
 */
export function ActivationChecklist({ bots }: { bots: Chatbot[] }) {
    const api = useApi();
    const [fetchedHasConversation, setHasConversation] = useState<boolean | null>(null);
    // No bots means no conversations; no request needed to know that.
    const hasConversation = bots.length === 0 ? false : fetchedHasConversation;

    useEffect(() => {
        if (bots.length === 0) return;
        const controller = new AbortController();
        api.listOrgConversations({ limit: 1 }, controller.signal)
            .then((rows) => setHasConversation(rows.length > 0))
            // If this fails, the checklist simply doesn't render.
            .catch(() => setHasConversation(null));
        return () => controller.abort();
    }, [api, bots.length]);

    if (hasConversation === null) return null;

    // "Has a document" means a bot that can answer. A bot flips draft → ready
    // when its first document finishes ingesting, so `status` already encodes
    // it, with no extra request.
    const readyBot = bots.find((bot) => bot.status === "ready");
    const firstBot = bots[0];

    const steps: Step[] = [
        {
            title: "Create a chatbot",
            body: "Give it a name. It starts empty and only ever answers from what you give it.",
            done: bots.length > 0,
        },
        {
            title: "Upload a document",
            body: "A PDF, Word file or text file. Your bot is ready to answer about it within seconds.",
            done: readyBot !== undefined,
            action: firstBot && {
                label: "Upload a document",
                href: `/dashboard/bots/${firstBot.id}/sources`,
            },
        },
        {
            title: "Ask it a question",
            body: "Try one your document answers, then one it doesn't. Watch it cite the first and decline the second.",
            done: hasConversation === true,
            action: readyBot && {
                label: "Open the playground",
                href: `/dashboard/bots/${readyBot.id}/playground`,
            },
        },
    ];

    const doneCount = steps.filter((s) => s.done).length;
    if (doneCount === steps.length) return null;
    const currentIndex = steps.findIndex((s) => !s.done);

    return (
        <section
            aria-labelledby="activation-heading"
            className="mb-6 flex flex-col gap-4 rounded-lg bg-surface p-5"
        >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="activation-heading" className="text-md font-medium text-text-primary">
                    Get your first answer in three steps
                </h2>
                <p className="tabular text-xs text-text-tertiary">
                    {doneCount} of {steps.length} done
                </p>
            </div>

            <ol className="grid gap-3 md:grid-cols-3">
                {steps.map((step, index) => {
                    const current = index === currentIndex;
                    return (
                        <li
                            key={step.title}
                            aria-current={current ? "step" : undefined}
                            className={cn(
                                "flex flex-col gap-2 rounded-md p-4",
                                current ? "bg-accent-subtle" : "bg-elevated",
                            )}
                        >
                            <div className="flex items-center gap-2">
                                <span
                                    className={cn(
                                        "tabular flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium",
                                        step.done
                                            ? "bg-success text-success-foreground"
                                            : current
                                              ? "bg-accent-solid text-primary-foreground"
                                              : "bg-background text-text-tertiary",
                                    )}
                                >
                                    {step.done ? <Check className="size-3.5" aria-hidden /> : index + 1}
                                </span>
                                <h3
                                    className={cn(
                                        "text-sm font-medium",
                                        step.done ? "text-text-secondary line-through decoration-text-tertiary" : "text-text-primary",
                                    )}
                                >
                                    {step.title}
                                    {step.done && <span className="sr-only"> (done)</span>}
                                </h3>
                            </div>
                            <p className="text-sm text-text-secondary">{step.body}</p>
                            {current && step.action && (
                                <Link
                                    href={step.action.href}
                                    className="mt-auto flex min-h-11 items-center gap-1 self-start text-sm font-medium text-accent-solid underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-8"
                                >
                                    {step.action.label}
                                    <ArrowRight strokeWidth={1.5} className="size-4" aria-hidden />
                                </Link>
                            )}
                            {current && index === 0 && (
                                <p className="mt-auto text-xs text-text-tertiary">Use the button below to start.</p>
                            )}
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}
