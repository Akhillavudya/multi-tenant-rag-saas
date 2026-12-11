import {
    BarChart3,
    Bot,
    CreditCard,
    MessagesSquare,
    Settings,
    type LucideIcon,
} from "lucide-react";

/**
 * The app's destinations, in one place.
 *
 * Both the sidebar and the Cmd+K palette render from this array. Keeping two
 * lists would mean every new page is one edit away from being invisible in
 * search — the specific failure that makes command palettes feel unreliable and
 * therefore unused.
 */
export interface NavItem {
    label: string;
    href: string;
    icon: LucideIcon;
    /** Extra words the palette matches on but the sidebar never shows. Lets
     *  someone find "Usage" by typing "billing" or "quota". */
    keywords?: string[];
}

export const NAV_ITEMS = [
    {
        label: "Chatbots",
        href: "/dashboard",
        icon: Bot,
        keywords: ["bots", "agents", "assistants", "home"],
    },
    {
        label: "Conversations",
        href: "/dashboard/conversations",
        icon: MessagesSquare,
        keywords: ["chats", "history", "transcripts", "logs"],
    },
    {
        label: "Usage",
        href: "/dashboard/usage",
        icon: BarChart3,
        keywords: ["quota", "limits", "messages", "consumption"],
    },
    {
        label: "Billing",
        href: "/dashboard/billing",
        icon: CreditCard,
        keywords: ["plan", "upgrade", "subscription", "invoice", "payment", "stripe"],
    },
    {
        label: "Settings",
        href: "/dashboard/settings",
        icon: Settings,
        keywords: ["preferences", "model", "provider", "api", "team"],
    },
] as const satisfies readonly NavItem[];

/**
 * Which nav item owns the current URL.
 *
 * Prefix matching, except for "/dashboard" itself. Without that exception the
 * root entry would light up on every child route and two items would look
 * active at once — the classic sidebar bug where "Home" never turns off.
 */
export function isActivePath(href: string, pathname: string): boolean {
    // The bot pages live at /dashboard/bots/*, so they belong to "Chatbots"
    // even though that item's href is the bare /dashboard.
    if (href === "/dashboard") {
        return pathname === "/dashboard" || pathname.startsWith("/dashboard/bots");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Human-readable trail for the top bar.
 *
 * Derived from the URL rather than passed down from each page, so a new route
 * gets a breadcrumb for free and no page can forget to set one. Segments that
 * look like ids (UUIDs) are dropped — "a3f2-…" tells a user nothing, and the
 * page itself renders the real name once it has loaded the record.
 */
const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function breadcrumbsFor(pathname: string): { label: string; href: string }[] {
    const segments = pathname.split("/").filter(Boolean);
    const crumbs: { label: string; href: string }[] = [];
    let href = "";

    for (const segment of segments) {
        href += `/${segment}`;
        if (UUID_RE.test(segment)) continue;
        crumbs.push({ label: titleCase(segment), href });
    }

    return crumbs;
}

function titleCase(segment: string): string {
    return segment
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}
