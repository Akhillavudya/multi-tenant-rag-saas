"use client";

import { AlertTriangle, ArrowUpRight, Gauge, OctagonAlert, RotateCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { PLANS } from "@/components/billing/plan-cards";
import { DailyChart } from "@/components/usage/daily-chart";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useApi } from "@/hooks/use-api";
import { ApiAbortError, describeApiError } from "@/lib/api";
import type { DailyUsage, PlanTier, Usage } from "@/lib/api-types";
import { cn } from "@/lib/utils";

/** Share of a cap at which a meter turns amber: early enough to act on. */
const WARN_AT = 0.8;
const TREND_DAYS = 30;

type LoadState =
    | { kind: "loading" }
    | { kind: "error"; message: string }
    | { kind: "ready"; usage: Usage; daily: DailyUsage | null };

/**
 * The usage page (PHASE4 4.6): consumption against plan caps, a 30-day trend,
 * and what the next plan unlocks. This page is the bridge into billing.
 *
 * Numbers come straight from `GET /api/bots/usage`, the same function the
 * backend uses to ENFORCE the caps. What this page shows and what the API
 * refuses can't disagree, because they are the same computation.
 */
export function UsageOverview() {
    const api = useApi();
    const [state, setState] = useState<LoadState>({ kind: "loading" });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        Promise.all([
            api.getUsage(controller.signal),
            // The chart is a nice-to-have; the meters are the page. A chart
            // failure leaves the meters standing rather than erroring the page.
            api.getDailyUsage(TREND_DAYS, controller.signal).catch(() => null),
        ])
            .then(([usage, daily]) => setState({ kind: "ready", usage, daily }))
            .catch((error: unknown) => {
                if (controller.signal.aborted || error instanceof ApiAbortError) return;
                setState({ kind: "error", message: describeApiError(error) });
            });
        return () => controller.abort();
    }, [api, attempt]);

    if (state.kind === "loading") return <UsageSkeleton />;

    if (state.kind === "error") {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Usage unavailable</CardTitle>
                    <CardDescription>{state.message}</CardDescription>
                </CardHeader>
                <CardContent>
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
                </CardContent>
            </Card>
        );
    }

    const { usage, daily } = state;
    const messagesFull = usage.messages_used >= usage.messages_limit;

    return (
        <div className="flex flex-col gap-6">
            {messagesFull && <LimitReachedBanner usage={usage} />}

            <Card>
                <CardHeader>
                    <CardTitle>
                        <h2>This month</h2>
                    </CardTitle>
                    <CardDescription>
                        {formatPeriod(usage.period)}. Message counts reset on the 1st (UTC).
                        Chatbots and documents don&apos;t reset: delete one to free a slot.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <ul className="flex flex-col gap-5">
                        <Meter name="Messages" used={usage.messages_used} limit={usage.messages_limit} />
                        <Meter name="Documents" used={usage.documents_used} limit={usage.documents_limit} />
                        <Meter name="Chatbots" used={usage.chatbots_used} limit={usage.chatbots_limit} />
                    </ul>
                </CardContent>
            </Card>

            {daily && (
                <Card>
                    <CardHeader>
                        <CardTitle>
                            <h2>Messages per day</h2>
                        </CardTitle>
                        <CardDescription>
                            Questions asked across all your chatbots, website and playground, over
                            the last {TREND_DAYS} days.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-8">
                        <DailyChart days={daily.days} />
                    </CardContent>
                </Card>
            )}

            <PlanCard plan={usage.plan} />
        </div>
    );
}

// --------------------------------------------------------------------------
// Meter
// --------------------------------------------------------------------------

/**
 * One quota as name · bar · figure. The fill carries severity (accent → amber
 * → red) and the track is a pale step of the SAME hue, so the bar reads as
 * one object. Severity is never colour alone: amber and red come with an
 * icon and a word (WCAG 1.4.1).
 */
function Meter({ name, used, limit }: { name: string; used: number; limit: number }) {
    const share = limit > 0 ? Math.min(1, used / limit) : 1;
    const level = share >= 1 ? "full" : share >= WARN_AT ? "warn" : "ok";
    const tone = {
        ok: { fill: "bg-accent-solid", track: "bg-accent-subtle" },
        warn: { fill: "bg-warning", track: "bg-warning-subtle" },
        full: { fill: "bg-error", track: "bg-error-subtle" },
    }[level];

    return (
        <li className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
                <span className="flex items-center gap-1.5 text-sm text-text-primary">
                    {name}
                    {level === "warn" && (
                        <span className="flex items-center gap-1 text-xs text-warning">
                            <AlertTriangle className="size-3.5" aria-hidden />
                            Nearly full
                        </span>
                    )}
                    {level === "full" && (
                        <span className="flex items-center gap-1 text-xs text-error">
                            <OctagonAlert className="size-3.5" aria-hidden />
                            Limit reached
                        </span>
                    )}
                </span>
                <span className="tabular text-sm text-text-secondary">
                    <span className="font-medium text-text-primary">{used.toLocaleString()}</span> /{" "}
                    {limit.toLocaleString()}
                </span>
            </div>
            <div
                role="meter"
                aria-label={name}
                aria-valuemin={0}
                aria-valuemax={limit}
                aria-valuenow={Math.min(used, limit)}
                aria-valuetext={`${used.toLocaleString()} of ${limit.toLocaleString()}`}
                className={cn("h-2 overflow-hidden rounded-full", tone.track)}
            >
                {/* scaleX, not width: the fill animates on the compositor
                    instead of re-running layout every frame. */}
                <div
                    className={cn(
                        "h-full origin-left rounded-full transition-transform duration-500 ease-swift motion-reduce:transition-none",
                        tone.fill,
                    )}
                    style={{ transform: `scaleX(${share})` }}
                />
            </div>
        </li>
    );
}

// --------------------------------------------------------------------------
// Limit reached + plan
// --------------------------------------------------------------------------

function LimitReachedBanner({ usage }: { usage: Usage }) {
    return (
        <div
            role="status"
            className="flex flex-col gap-3 rounded-lg bg-accent-subtle p-4 sm:flex-row sm:items-center sm:justify-between"
        >
            <div className="flex items-start gap-3">
                <Gauge strokeWidth={1.5} className="mt-0.5 size-5 shrink-0 text-accent-solid" aria-hidden />
                <div className="flex flex-col gap-0.5">
                    <p className="text-sm font-medium text-text-primary">
                        All {usage.messages_limit.toLocaleString()} messages used this month
                    </p>
                    <p className="text-sm text-text-secondary">
                        Visitors on your website now see a &ldquo;monthly limit reached&rdquo; note
                        instead of an answer. Your bots answer again on the 1st, or right away on
                        a bigger plan.
                    </p>
                </div>
            </div>
            <Button
                nativeButton={false}
                render={<Link href="/dashboard/billing" />}
                className="min-h-11 shrink-0 sm:min-h-8"
            >
                See plans
            </Button>
        </div>
    );
}

function PlanCard({ plan }: { plan: PlanTier }) {
    const current = PLANS.find((p) => p.tier === plan);
    const next = PLANS[PLANS.findIndex((p) => p.tier === plan) + 1];

    return (
        <Card>
            <CardHeader>
                <CardDescription>Current plan</CardDescription>
                <CardTitle>
                    <h2 className="text-md">{current?.name ?? plan}</h2>
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                {next ? (
                    <div className="flex flex-col gap-1.5">
                        <p className="text-sm text-text-secondary">
                            {next.name} ({next.price}
                            {next.cadence}) unlocks:
                        </p>
                        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-text-primary">
                            {next.features.map((feature) => (
                                <li key={feature}>{feature}</li>
                            ))}
                        </ul>
                    </div>
                ) : (
                    <p className="text-sm text-text-secondary">
                        You&apos;re on our largest plan. Need more? Contact us.
                    </p>
                )}
                <Button
                    variant={next ? "default" : "outline"}
                    nativeButton={false}
                    render={<Link href="/dashboard/billing" />}
                    className="min-h-11 shrink-0 sm:min-h-8"
                >
                    {next ? `Upgrade to ${next.name}` : "Manage billing"}
                    <ArrowUpRight strokeWidth={1.5} aria-hidden />
                </Button>
            </CardContent>
        </Card>
    );
}

function UsageSkeleton() {
    return (
        <div className="flex flex-col gap-6" aria-hidden>
            <div className="flex flex-col gap-5 rounded-lg bg-surface p-4">
                <Skeleton className="h-5 w-32" />
                {[0, 1, 2].map((i) => (
                    <div key={i} className="flex flex-col gap-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-2 w-full rounded-full" />
                    </div>
                ))}
            </div>
            <Skeleton className="h-64 rounded-lg" />
        </div>
    );
}

/** "2026-12" → "December 2026". */
function formatPeriod(period: string): string {
    const [year, month] = period.split("-").map(Number);
    return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" }).format(
        new Date(Date.UTC(year, month - 1, 15)),
    );
}
