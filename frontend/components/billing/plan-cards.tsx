"use client";

import { AlertTriangle, Check, ExternalLink, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useApi } from "@/hooks/use-api";
import { ApiError } from "@/lib/api";
import type { PaidPlan, PlanTier, Subscription } from "@/lib/api-types";
import { cn } from "@/lib/utils";

/**
 * The billing surface: current plan, what each tier unlocks, and the two
 * buttons that change it.
 *
 * **Everything shown here is server-decided.** The plan, the caps and the
 * status all come from `GET /billing/subscription`, which reads the org row the
 * backend actually enforces. The catalogue below is presentation copy only —
 * prices and feature lines a human wrote — and none of it participates in a
 * decision. The one place that matters: the "Current" badge is driven by
 * `subscription.plan`, never by which card the user last clicked.
 *
 * **Two flows, and only one of them is ours.** Upgrading opens Stripe Checkout;
 * everything afterwards — cancel, switch tier, update card, download invoices —
 * opens Stripe's customer portal. Reimplementing those means handling
 * proration, tax and dunning, which is how people get charged twice.
 */

export interface PlanCopy {
    tier: PlanTier;
    name: string;
    price: string;
    cadence?: string;
    tagline: string;
    features: string[];
    /** The one tier the accent colour is spent on. Exactly one, by design. */
    featured?: boolean;
}

export const PLANS: readonly PlanCopy[] = [
    {
        tier: "free",
        name: "Free",
        price: "$0",
        tagline: "Enough to prove it works on your own documents.",
        features: ["1 chatbot", "100 messages / month", "5 documents"],
    },
    {
        tier: "pro",
        name: "Pro",
        price: "$29",
        cadence: "/month",
        tagline: "For a real support bot on a real website.",
        features: [
            "5 chatbots",
            "2,000 messages / month",
            "100 documents",
            "Remove “Powered by” branding",
        ],
        featured: true,
    },
    {
        tier: "business",
        name: "Business",
        price: "$99",
        cadence: "/month",
        tagline: "For teams running several bots across several sites.",
        features: [
            "20 chatbots",
            "10,000 messages / month",
            "1,000 documents",
            "Remove “Powered by” branding",
        ],
    },
];

const PLAN_ORDER: Record<PlanTier, number> = { free: 0, pro: 1, business: 2 };

export function PlanCards() {
    const api = useApi();
    const [subscription, setSubscription] = useState<Subscription | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    /** Which button is mid-redirect. Also disables the others, so a double
     *  click cannot open two Checkout sessions for the same org. */
    const [pending, setPending] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    const load = useCallback(
        (signal?: AbortSignal) =>
            api
                .getSubscription(signal)
                .then(setSubscription)
                .catch((error) => {
                    if (signal?.aborted) return;
                    setLoadError(
                        error instanceof ApiError
                            ? error.message
                            : "Could not load your plan.",
                    );
                }),
        [api],
    );

    useEffect(() => {
        // Aborted on unmount, which also neutralises React's double-invoked
        // dev effects firing the request twice on every mount.
        const controller = new AbortController();
        void load(controller.signal);
        return () => controller.abort();
    }, [load]);

    async function startCheckout(plan: PaidPlan) {
        setPending(plan);
        setActionError(null);
        try {
            const { url } = await api.createCheckout(plan);
            // Full navigation, not router.push — the URL is on Stripe's domain
            // and Next's client router only handles in-app routes.
            window.location.assign(url);
        } catch (error) {
            setPending(null);
            setActionError(
                error instanceof ApiError
                    ? error.message
                    : "Could not start checkout. Please try again.",
            );
        }
    }

    async function openPortal() {
        setPending("portal");
        setActionError(null);
        try {
            const { url } = await api.createPortalSession();
            window.location.assign(url);
        } catch (error) {
            setPending(null);
            setActionError(
                error instanceof ApiError && error.status === 409
                    ? "You do not have a subscription to manage yet."
                    : "Could not open the billing portal. Please try again.",
            );
        }
    }

    if (loadError) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">Plan unavailable</CardTitle>
                    <CardDescription>{loadError}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button variant="outline" size="sm" onClick={() => load()}>
                        Try again
                    </Button>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            <CurrentPlanCard
                subscription={subscription}
                pending={pending === "portal"}
                disabled={pending !== null}
                onManage={openPortal}
            />

            {actionError && (
                // role="alert" so the failure is announced. A redirect that
                // silently does not happen is otherwise invisible to anyone not
                // watching the button.
                <p
                    role="alert"
                    className="flex items-center gap-2 text-sm text-error"
                >
                    <AlertTriangle aria-hidden className="size-4 shrink-0" />
                    {actionError}
                </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {PLANS.map((plan) => (
                    <PlanCard
                        key={plan.tier}
                        plan={plan}
                        currentPlan={subscription?.plan ?? null}
                        pending={pending === plan.tier}
                        disabled={pending !== null}
                        onSelect={() => startCheckout(plan.tier as PaidPlan)}
                        onManage={openPortal}
                    />
                ))}
            </div>

            <p className="text-xs text-text-tertiary">
                Payments are handled by Stripe — we never see your card details.
                This deployment runs Stripe in test mode, so use card{" "}
                <code className="font-mono">4242 4242 4242 4242</code> with any
                future expiry and any CVC. No money moves.
            </p>
        </div>
    );
}

function CurrentPlanCard({
    subscription,
    pending,
    disabled,
    onManage,
}: {
    subscription: Subscription | null;
    pending: boolean;
    disabled: boolean;
    onManage: () => void;
}) {
    if (!subscription) {
        // A skeleton, not a spinner: the shape of what is coming is known, so
        // the layout can be reserved and nothing jumps when data lands.
        return (
            <Card>
                <CardHeader className="gap-3">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-6 w-40" />
                </CardHeader>
            </Card>
        );
    }

    const hasSubscription = subscription.status !== null;

    return (
        <Card>
            <CardHeader className="flex-row items-start justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-1">
                    <CardDescription>Current plan</CardDescription>
                    <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-base capitalize">
                            {subscription.plan}
                        </CardTitle>
                        <StatusBadge subscription={subscription} />
                    </div>
                    <PeriodNote subscription={subscription} />
                </div>

                {hasSubscription && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onManage}
                        disabled={disabled}
                    >
                        {pending ? (
                            <Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
                        ) : (
                            <ExternalLink aria-hidden className="size-4" />
                        )}
                        Manage billing
                    </Button>
                )}
            </CardHeader>
        </Card>
    );
}

/**
 * The status pill.
 *
 * `cancel_at_period_end` is checked BEFORE status, and that order is the whole
 * point of the component. Stripe leaves a cancelled subscription `active` until
 * the paid period elapses, so showing a bare "Active" to someone who just
 * cancelled reads as "the cancellation failed" — and they cancel again, then
 * email support.
 */
function StatusBadge({ subscription }: { subscription: Subscription }) {
    if (subscription.status === null) return null;

    if (subscription.cancel_at_period_end) {
        return (
            <Badge variant="outline" className="text-warning">
                Ending soon
            </Badge>
        );
    }

    switch (subscription.status) {
        case "active":
        case "trialing":
            return <Badge variant="outline">Active</Badge>;
        case "past_due":
            return (
                <Badge variant="outline" className="text-warning">
                    Payment failed
                </Badge>
            );
        case "canceled":
        case "unpaid":
        case "incomplete_expired":
            return <Badge variant="outline">Cancelled</Badge>;
        default:
            // An unrecognised status is rendered, not hidden. The backend
            // stores whatever Stripe sends precisely so a new status degrades
            // rather than breaking; swallowing it here would undo that.
            return <Badge variant="outline">{subscription.status}</Badge>;
    }
}

function PeriodNote({ subscription }: { subscription: Subscription }) {
    if (!subscription.current_period_end || subscription.status === null) {
        return null;
    }

    const date = new Date(subscription.current_period_end);
    if (Number.isNaN(date.getTime())) return null;

    const formatted = date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
    });

    if (subscription.cancel_at_period_end) {
        return (
            <p className="text-sm text-text-secondary">
                You keep {subscription.plan} access until {formatted}, then move
                back to Free.
            </p>
        );
    }

    if (subscription.status === "past_due") {
        return (
            <p className="text-sm text-text-secondary">
                We could not take your last payment. Update your card to keep
                your plan — access continues while Stripe retries.
            </p>
        );
    }

    return (
        <p className="text-sm text-text-secondary">Renews {formatted}.</p>
    );
}

function PlanCard({
    plan,
    currentPlan,
    pending,
    disabled,
    onSelect,
    onManage,
}: {
    plan: PlanCopy;
    currentPlan: PlanTier | null;
    pending: boolean;
    disabled: boolean;
    onSelect: () => void;
    onManage: () => void;
}) {
    const isCurrent = currentPlan === plan.tier;
    const isFree = plan.tier === "free";
    // A downgrade goes through the portal, not through Checkout: Stripe owns
    // the proration maths and the "when does it take effect" question.
    const isDowngrade =
        currentPlan !== null && PLAN_ORDER[plan.tier] < PLAN_ORDER[currentPlan];

    return (
        <Card
            className={cn(
                "flex flex-col",
                plan.featured && !isCurrent && "ring-1 ring-accent",
                isCurrent && "bg-elevated",
            )}
        >
            <CardHeader className="gap-2">
                <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-sm">{plan.name}</CardTitle>
                    {isCurrent && <Badge variant="outline">Current</Badge>}
                </div>
                <p className="flex items-baseline gap-1">
                    {/* Tabular numerals so prices align down the row rather
                        than shifting with digit widths. */}
                    <span className="font-mono text-2xl tabular-nums text-text-primary">
                        {plan.price}
                    </span>
                    {plan.cadence && (
                        <span className="text-sm text-text-tertiary">
                            {plan.cadence}
                        </span>
                    )}
                </p>
                <CardDescription>{plan.tagline}</CardDescription>
            </CardHeader>

            <CardContent className="flex flex-1 flex-col justify-between gap-6">
                <ul className="flex flex-col gap-2">
                    {plan.features.map((feature) => (
                        <li
                            key={feature}
                            className="flex items-start gap-2 text-sm text-text-secondary"
                        >
                            <Check
                                aria-hidden
                                className="mt-0.5 size-4 shrink-0 text-accent-solid"
                            />
                            {feature}
                        </li>
                    ))}
                </ul>

                {isCurrent ? (
                    <Button variant="outline" size="sm" disabled>
                        Your plan
                    </Button>
                ) : isFree || isDowngrade ? (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onManage}
                        disabled={disabled || currentPlan === null}
                    >
                        Change in billing portal
                    </Button>
                ) : (
                    <Button
                        size="sm"
                        onClick={onSelect}
                        disabled={disabled}
                        variant={plan.featured ? "default" : "outline"}
                    >
                        {pending && (
                            <Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
                        )}
                        Upgrade to {plan.name}
                    </Button>
                )}
            </CardContent>
        </Card>
    );
}
