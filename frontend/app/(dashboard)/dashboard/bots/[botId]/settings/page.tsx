import { BotSettings } from "@/components/settings/bot-settings";

/** Per-bot Settings tab (PHASE4 4.5): persona, model, widget key, danger zone. */
export default async function BotSettingsPage({
    params,
}: {
    params: Promise<{ botId: string }>;
}) {
    const { botId } = await params;
    return <BotSettings key={botId} chatbotId={botId} />;
}
