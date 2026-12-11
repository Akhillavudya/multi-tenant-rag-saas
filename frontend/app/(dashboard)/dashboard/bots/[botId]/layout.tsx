import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { BotTabs } from "@/components/chatbots/bot-tabs";
import { PageHeader } from "@/components/shell/page-header";
import { ApiError, createApiClient } from "@/lib/api";
import type { Chatbot } from "@/lib/api-types";

interface BotLayoutProps {
    children: React.ReactNode;
    /** A Promise since Next 15: params are resolved lazily so a layout that
     *  never reads them does not block rendering on them. */
    params: Promise<{ botId: string }>;
}

/**
 * Loads one bot on the server, with the signed-in user's token.
 *
 * `cache()` dedupes calls within ONE server render: generateMetadata and the
 * layout both need the bot, and without it the API is hit twice per page
 * load. It is per-request, never shared between users — a module-level Map
 * here would serve one tenant's bot to the next visitor.
 *
 * 404 and 422 both become notFound(). 422 is what FastAPI returns for a
 * malformed UUID in the URL; to a user, "/bots/banana" and a deleted bot are
 * the same thing — a page that does not exist. Showing a 404 for another
 * org's bot (the API answers 404, not 403) also avoids confirming that the
 * id exists at all.
 */
const getBot = cache(async (botId: string): Promise<Chatbot> => {
    const { getToken } = await auth();
    const api = createApiClient(() => getToken());
    try {
        return await api.getChatbot(botId);
    } catch (error) {
        if (error instanceof ApiError && (error.status === 404 || error.status === 422)) {
            notFound();
        }
        // Anything else (API down, 500) is a real failure and goes to the
        // nearest error boundary rather than pretending the bot is missing.
        throw error;
    }
});

export async function generateMetadata({ params }: BotLayoutProps): Promise<Metadata> {
    const { botId } = await params;
    const bot = await getBot(botId);
    return { title: bot.name };
}

/**
 * The frame around every per-bot page: name, a one-line description, tabs.
 *
 * A layout rather than a header copied into each tab, so switching from
 * Sources to Playground re-renders only the tab body — the name and the tab
 * bar stay mounted and the switch feels instant.
 */
export default async function BotLayout({ children, params }: BotLayoutProps) {
    const { botId } = await params;
    const bot = await getBot(botId);

    return (
        <>
            <PageHeader
                title={bot.name}
                description={
                    bot.status === "draft"
                        ? "Upload a document to bring this bot to life."
                        : (bot.system_prompt ?? "Answers only from your documents, with citations.")
                }
                className="mb-4"
            />
            <BotTabs botId={bot.id} />
            {children}
        </>
    );
}
