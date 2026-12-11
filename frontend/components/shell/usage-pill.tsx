"use client";

import { useEffect, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useApi } from "@/hooks/use-api";
import type { Usage } from "@/lib/api-types";
import { cn } from "@/lib/utils";

/** Fraction of the monthly quota at which the pill starts warning. */
const WARN_AT = 0.8;
const DANGER_AT = 0.95;

/**
 * Monthly message consumption, always visible in the top bar.
 *
 * Deliberately shows the FLOW limit (messages, which reset monthly) rather than
 * the stock limits (chatbots, documents). A stock limit is discovered at the
 * moment you try to exceed it and the fix is obvious — delete one. A flow limit
 * ends your service mid-sentence and cannot be fixed by tidying up, so it is
 * the one that has to be visible before it bites.
 */
export function UsagePill() {
    const api = useApi();
    const [usage, setUsage] = useState<Usage | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        // Cancels the request if the user navigates away mid-flight. Without
        // it, the response resolves into an unmounted component — a leak, and
        // in dev's double-invoked effects, a duplicate request every time.
        const controller = new AbortController();

        api.getUsage(controller.signal)
            .then(setUsage)
            .catch(() => {
                // Silent. This is ambient information: a failed usage fetch
                // must never produce a toast that interrupts whatever the user
                // is actually doing. Rendering nothing is the correct failure.
                if (!controller.signal.aborted) setFailed(true);
            });

        return () => controller.abort();
    }, [api]);

    if (failed) return null;
    if (!usage) return <Skeleton className="h-6 w-28 rounded-full" />;

    // A limit of 0 would divide by zero; treat it as "no quota configured".
    const ratio =
        usage.messages_limit > 0
            ? usage.messages_used / usage.messages_limit
            : 0;

    const tone =
        ratio >= DANGER_AT
            ? "border-error/30 bg-error-subtle text-error"
            : ratio >= WARN_AT
              ? "border-warning/30 bg-warning-subtle text-warning"
              : "border-border bg-elevated text-text-secondary";

    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <span
                        className={cn(
                            "flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs",
                            tone,
                        )}
                    >
                        {/* tabular figures: without them the pill's width
                            twitches as the count ticks 999 → 1000 and the
                            breadcrumb beside it jumps. */}
                        <span className="tabular">
                            {usage.messages_used.toLocaleString()}
                        </span>
                        <span className="opacity-60">/</span>
                        <span className="tabular opacity-60">
                            {usage.messages_limit.toLocaleString()}
                        </span>
                    </span>
                }
            />
            <TooltipContent>
                <p className="font-medium capitalize">{usage.plan} plan</p>
                <p className="text-text-secondary">
                    {usage.messages_used.toLocaleString()} of{" "}
                    {usage.messages_limit.toLocaleString()} messages used in{" "}
                    {usage.period}
                </p>
            </TooltipContent>
        </Tooltip>
    );
}
