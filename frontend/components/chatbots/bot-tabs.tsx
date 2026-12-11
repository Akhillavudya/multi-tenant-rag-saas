"use client";

import {
    FileText,
    MessageSquareText,
    MessagesSquare,
    Settings,
    type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

interface BotTab {
    label: string;
    /** Path segment under /dashboard/bots/[botId]/. */
    segment: string;
    icon: LucideIcon;
}

/** In the order a new bot is set up: give it documents, test it, watch real
 *  traffic, then tune it. */
const TABS: readonly BotTab[] = [
    { label: "Sources", segment: "sources", icon: FileText },
    { label: "Playground", segment: "playground", icon: MessageSquareText },
    { label: "Conversations", segment: "conversations", icon: MessagesSquare },
    { label: "Settings", segment: "settings", icon: Settings },
];

/**
 * The per-bot tab bar.
 *
 * Its own client component because "which tab is active" depends on the URL,
 * and only the browser knows the URL after a client-side navigation. The
 * layout around it stays a Server Component.
 *
 * Links, not ARIA `role="tablist"`. ARIA tabs are for panels that swap in
 * place on the same page; these change the URL, are bookmarkable and work
 * with the back button, so they are navigation — and `aria-current="page"` is
 * how navigation announces "you are here".
 */
export function BotTabs({ botId }: { botId: string }) {
    const pathname = usePathname();

    return (
        <nav aria-label="Chatbot sections" className="mb-6 border-b border-border">
            <ul className="-mb-px flex gap-1 overflow-x-auto">
                {TABS.map((tab) => {
                    const href = `/dashboard/bots/${botId}/${tab.segment}`;
                    const active = pathname === href || pathname.startsWith(`${href}/`);
                    return (
                        <li key={tab.segment}>
                            <Link
                                href={href}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    // min-h-11: 44px tap target on touch screens.
                                    "flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm outline-none transition-colors duration-150 ease-swift focus-visible:ring-3 focus-visible:ring-ring/50",
                                    active
                                        ? "border-accent-solid text-text-primary"
                                        : "border-transparent text-text-secondary hover:text-text-primary",
                                )}
                            >
                                <tab.icon strokeWidth={1.5} className="size-4" aria-hidden />
                                {tab.label}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
