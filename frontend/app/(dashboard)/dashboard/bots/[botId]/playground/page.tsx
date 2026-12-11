import { ChatPanel } from "@/components/playground/chat-panel";

/**
 * Playground tab — the screen you demo to clients (PHASE4 4.3).
 *
 * A Server Component that only unwraps the route param and mounts the client
 * chat panel. `key={botId}` makes switching bots throw away the old panel's
 * state: without it, React reuses the component and the previous bot's
 * conversation (and conversation_id) would carry over into the next bot.
 */
export default async function PlaygroundPage({
    params,
}: {
    params: Promise<{ botId: string }>;
}) {
    const { botId } = await params;
    return <ChatPanel key={botId} chatbotId={botId} />;
}
