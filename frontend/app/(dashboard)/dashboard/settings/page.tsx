import type { Metadata } from "next";

import { EmbedSnippet } from "@/components/settings/embed-snippet";
import { ModelOverview } from "@/components/settings/model-overview";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Settings" };

/**
 * Org-level settings: the embed snippet for every bot (Phase 5), and which
 * model each bot runs (4.5). Per-bot editing (instructions, model, key,
 * deletion) lives on each bot's own Settings tab; this page is the overview
 * and the place to copy snippets from.
 */
export default function SettingsPage() {
    return (
        <>
            <PageHeader
                title="Settings"
                description="Embed code and model choices for every chatbot in this organization."
            />

            <section
                className="flex flex-col gap-4"
                aria-labelledby="embed-heading"
            >
                <div>
                    <h2
                        id="embed-heading"
                        className="text-base font-semibold text-text-primary"
                    >
                        Embed on your website
                    </h2>
                    <p className="text-sm text-text-secondary">
                        One script tag per chatbot. No build step, no npm
                        install, works on any site.
                    </p>
                </div>

                <EmbedSnippet />
            </section>

            <section
                className="mt-8 flex flex-col gap-4"
                aria-labelledby="config-heading"
            >
                <h2
                    id="config-heading"
                    className="text-base font-semibold text-text-primary"
                >
                    Models
                </h2>
                <ModelOverview />
            </section>
        </>
    );
}
