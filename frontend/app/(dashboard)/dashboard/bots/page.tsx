import { redirect } from "next/navigation";

/**
 * The top bar's breadcrumb is derived from the URL, so on a bot page it shows
 * "Dashboard › Bots › Sources" and "Bots" is a link to /dashboard/bots. The bot
 * list actually lives at /dashboard; this keeps that crumb from being a 404.
 */
export default function BotsIndexPage() {
    redirect("/dashboard");
}
