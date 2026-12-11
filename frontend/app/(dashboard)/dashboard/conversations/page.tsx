import type { Metadata } from "next";

import { ConversationInbox } from "@/components/conversations/conversation-inbox";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Conversations" };

/** The org-wide inbox (PHASE4 4.4). A Server Component shell around the
 *  client inbox, which owns the list, the filter and the open thread. */
export default function ConversationsPage() {
    return (
        <>
            <PageHeader
                title="Conversations"
                description="Every thread your bots have handled, with the sources behind each answer."
            />
            <ConversationInbox />
        </>
    );
}
