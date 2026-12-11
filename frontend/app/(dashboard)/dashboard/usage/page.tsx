import type { Metadata } from "next";

import { PageHeader } from "@/components/shell/page-header";
import { UsageOverview } from "@/components/usage/usage-overview";

export const metadata: Metadata = { title: "Usage" };

export default function UsagePage() {
    return (
        <>
            <PageHeader
                title="Usage"
                description="Messages, documents, and chatbots against your plan's limits."
            />
            <UsageOverview />
        </>
    );
}
