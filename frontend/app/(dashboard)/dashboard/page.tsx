import type { Metadata } from "next";

import { BotGrid } from "@/components/chatbots/bot-grid";

export const metadata: Metadata = { title: "Chatbots" };

/**
 * The dashboard home: the org's chatbots.
 *
 * A Server Component that does nothing but set the tab title and mount the
 * client grid. The data is fetched in the browser, not here, because the grid
 * owns optimistic inserts — it has to hold the list in client state anyway, and
 * fetching on the server as well would mean two sources of truth for one list.
 */
export default function ChatbotsPage() {
    return <BotGrid />;
}
