import { redirect } from "next/navigation";

/**
 * /dashboard/bots/[botId] has no content of its own; Sources is the default
 * tab. A server-side redirect (HTTP 307) rather than rendering Sources here
 * too, so every tab has exactly one URL — two URLs for one screen split
 * bookmarks and make "which tab is active" ambiguous.
 */
export default async function BotIndexPage({
    params,
}: {
    params: Promise<{ botId: string }>;
}) {
    const { botId } = await params;
    redirect(`/dashboard/bots/${botId}/sources`);
}
