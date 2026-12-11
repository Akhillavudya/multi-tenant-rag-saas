"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useApi } from "@/hooks/use-api";
import type { Chatbot } from "@/lib/api-types";

/**
 * The embed snippet, per chatbot — PLAN §Phase 5's dashboard deliverable.
 *
 * This is the handoff point of the entire product: everything built in Phases
 * 1–3 becomes useful to a customer at the moment they can copy three lines into
 * their own website. So the component's real job is not "display a string", it
 * is "make copying it impossible to get wrong" — hence the exact tag, the copy
 * button, and the honest note about what the key is.
 *
 * **Why the API base is read from the same env var the API client uses.**
 * The snippet must point at the deployment the customer's dashboard is actually
 * talking to. Hardcoding a production URL here would hand a staging user a
 * snippet that silently talks to production — which is the kind of bug you find
 * out about from a customer.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

function snippetFor(publicKey: string): string {
    // `defer` is not decoration: without it the script blocks the customer's
    // page from rendering while it downloads. A widget that delays someone
    // else's first paint is a widget that gets removed.
    return `<script\n  src="${API_BASE}/widget/loader.js"\n  data-bot-key="${publicKey}"\n  defer\n></script>`;
}

export function EmbedSnippet() {
    const api = useApi();
    const [bots, setBots] = useState<Chatbot[] | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        // Aborted on unmount: without it the response resolves into a component
        // that is gone, and React's double-invoked dev effects fire the request
        // twice every time.
        const controller = new AbortController();

        api.listChatbots(controller.signal)
            .then(setBots)
            .catch(() => {
                if (!controller.signal.aborted) setFailed(true);
            });

        return () => controller.abort();
    }, [api]);

    if (failed) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Embed on your website</CardTitle>
                    <CardDescription>
                        We couldn&apos;t load your chatbots. Refresh the page to
                        try again.
                    </CardDescription>
                </CardHeader>
            </Card>
        );
    }

    // Skeletons, never a spinner: the shape of what is coming is already known,
    // so the layout can be reserved and the page never jumps when data lands.
    if (!bots) {
        return (
            <Card>
                <CardHeader>
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-72" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-28 w-full rounded-lg" />
                </CardContent>
            </Card>
        );
    }

    if (bots.length === 0) {
        return (
            <Empty className="border border-dashed border-border bg-surface py-16">
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <ExternalLink strokeWidth={1.5} aria-hidden />
                    </EmptyMedia>
                    <EmptyTitle>No chatbots yet</EmptyTitle>
                    <EmptyDescription>
                        Create a chatbot and upload a document, then come back
                        here for the snippet that puts it on your website.
                    </EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            {bots.map((bot) => (
                <BotSnippet key={bot.id} bot={bot} />
            ))}
        </div>
    );
}

function BotSnippet({ bot }: { bot: Chatbot }) {
    const snippet = snippetFor(bot.public_key);
    const [copied, setCopied] = useState(false);

    // The confirmation resets itself. A tick that stays forever stops meaning
    // "copied just now", which is the only thing it was there to say.
    useEffect(() => {
        if (!copied) return;
        const timer = window.setTimeout(() => setCopied(false), 2000);
        return () => window.clearTimeout(timer);
    }, [copied]);

    async function copy() {
        try {
            await navigator.clipboard.writeText(snippet);
            setCopied(true);
        } catch {
            // The Clipboard API needs a secure context and a user gesture, and
            // refuses in some embedded browsers. The snippet is selectable text
            // either way, so failing silently leaves a working manual path
            // rather than an error the user can do nothing about.
        }
    }

    const domains = bot.widget_settings.allowed_domains;

    return (
        <Card>
            <CardHeader>
                <CardTitle>{bot.name}</CardTitle>
                <CardDescription>
                    Paste this just before the closing{" "}
                    <code className="rounded bg-elevated px-1 py-0.5 text-xs">
                        &lt;/body&gt;
                    </code>{" "}
                    tag of every page that should show the chat bubble.
                </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-3">
                <div className="relative">
                    {/* `overflow-x-auto` on the pre, not on the page: a long
                        API hostname must scroll inside its own box rather than
                        making the whole dashboard scroll sideways. */}
                    <pre className="overflow-x-auto rounded-lg border border-border bg-elevated p-4 pr-14 text-xs leading-relaxed">
                        <code>{snippet}</code>
                    </pre>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={copy}
                        className="absolute right-2 top-2"
                        aria-label={`Copy the embed snippet for ${bot.name}`}
                    >
                        {copied ? (
                            <Check className="size-4" aria-hidden />
                        ) : (
                            <Copy className="size-4" aria-hidden />
                        )}
                    </Button>
                    {/* The visual tick is not enough on its own — a screen
                        reader user gets no feedback from an icon swap. */}
                    <span role="status" aria-live="polite" className="sr-only">
                        {copied ? "Snippet copied to clipboard" : ""}
                    </span>
                </div>

                <p className="text-xs text-text-secondary">
                    The key in this snippet is <strong>public</strong> — it ends
                    up in your page&apos;s HTML source, and that is fine. It
                    only allows chatting with this one bot: it cannot read your
                    documents, your conversations, or your other chatbots.
                </p>

                <p className="text-xs text-text-secondary">
                    {domains.length > 0 ? (
                        <>
                            Restricted to{" "}
                            <span className="text-text-primary">
                                {domains.join(", ")}
                            </span>
                            . Browsers on other sites will be refused.
                        </>
                    ) : (
                        <>
                            This bot will answer on{" "}
                            <span className="text-text-primary">any site</span>{" "}
                            the snippet is pasted into. Add allowed domains in
                            the widget settings to restrict it.
                        </>
                    )}
                </p>
            </CardContent>
        </Card>
    );
}
