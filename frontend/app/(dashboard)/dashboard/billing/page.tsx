import type { Metadata } from "next";

import { PlanCards } from "@/components/billing/plan-cards";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Billing" };

/**
 * PLAN §6 Phase 6's dashboard surface.
 *
 * A Server Component that renders one Client Component. The heading and
 * description have no interactivity, so they cost nothing in the browser
 * bundle; everything that needs state — the fetch, the two redirects, the
 * pending flags — is isolated inside `PlanCards`.
 *
 * Deliberately NOT reading the subscription here and passing it down as a prop.
 * The page would then be rendered on the server per request, and the plan a
 * user sees would be a snapshot from the moment of navigation — stale exactly
 * when it matters most, which is the second after returning from Stripe
 * Checkout.
 */
export default function BillingPage() {
    return (
        <>
            <PageHeader
                title="Billing"
                description="Your plan, what it unlocks, and everything Stripe handles for you."
            />
            <PlanCards />
        </>
    );
}
