import { ConversationInbox } from "@/components/conversations/conversation-inbox";

/**
 * Per-bot Conversations tab: the same inbox as /dashboard/conversations,
 * pinned to this bot. One component, two entry points, so the two views can
 * never drift apart. `key` resets the inbox state when switching bots.
 */
export default async function BotConversationsPage({
    params,
}: {
    params: Promise<{ botId: string }>;
}) {
    const { botId } = await params;
    return <ConversationInbox key={botId} fixedBotId={botId} />;
}
