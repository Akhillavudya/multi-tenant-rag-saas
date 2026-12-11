"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useApi } from "@/hooks/use-api";
import type { Chatbot, Providers } from "@/lib/api-types";

/**
 * Org-wide view of which model answers for which bot.
 *
 * The model is a per-bot choice (PLAN §3 rule 4: one premium client on Claude,
 * everyone else on the free default), so it is edited on each bot's Settings
 * tab. This card answers the question a person lands on the org Settings page
 * with, "what are my bots running?", and links to where to change it.
 */
export function ModelOverview() {
    const api = useApi();
    const [data, setData] = useState<{ bots: Chatbot[]; providers: Providers | null } | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        Promise.all([
            api.listChatbots(controller.signal),
            api.getProviders(controller.signal).catch(() => null),
        ])
            .then(([bots, providers]) => setData({ bots, providers }))
            .catch(() => {
                if (!controller.signal.aborted) setFailed(true);
            });
        return () => controller.abort();
    }, [api]);

    if (failed) {
        return (
            <p role="alert" className="text-sm text-error">
                Couldn&apos;t load model settings. Refresh the page to try again.
            </p>
        );
    }

    if (!data) {
        return (
            <Card aria-hidden>
                <CardHeader>
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-4 w-72" />
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                    <Skeleton className="h-11 w-full" />
                    <Skeleton className="h-11 w-full" />
                </CardContent>
            </Card>
        );
    }

    const llm = data.providers?.llm;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Language model per chatbot</CardTitle>
                <CardDescription>
                    {llm ? (
                        <>
                            Bots without their own choice use{" "}
                            <span className="font-medium text-text-primary">{llm.default}</span>
                            {llm.fallback && (
                                <>
                                    , falling back to{" "}
                                    <span className="font-medium text-text-primary">{llm.fallback}</span>{" "}
                                    if it&apos;s unavailable
                                </>
                            )}
                            . Changes apply on the next message, no redeploy.
                        </>
                    ) : (
                        "Each chatbot can pin its own model."
                    )}
                </CardDescription>
            </CardHeader>
            <CardContent>
                {data.bots.length === 0 ? (
                    <p className="text-sm text-text-secondary">
                        No chatbots yet.{" "}
                        <Link href="/dashboard" className="text-accent-solid underline-offset-4 hover:underline">
                            Create one
                        </Link>{" "}
                        to choose its model.
                    </p>
                ) : (
                    <ul className="flex flex-col gap-1">
                        {data.bots.map((bot) => {
                            const pinned = bot.model_overrides.llm_provider;
                            return (
                                <li key={bot.id}>
                                    <Link
                                        href={`/dashboard/bots/${bot.id}/settings`}
                                        className="flex min-h-11 items-center justify-between gap-3 rounded-md px-3 text-sm outline-none transition-colors duration-150 ease-swift hover:bg-elevated focus-visible:ring-3 focus-visible:ring-ring/50"
                                    >
                                        <span className="truncate text-text-primary">{bot.name}</span>
                                        <span className="flex shrink-0 items-center gap-1 text-text-secondary">
                                            {typeof pinned === "string" ? pinned : "Default"}
                                            <ChevronRight strokeWidth={1.5} className="size-4" aria-hidden />
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}
