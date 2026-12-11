"use client";

import { OrganizationSwitcher, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ThemeToggle } from "@/components/theme-toggle";
import { isActivePath, NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/**
 * The persistent left rail. 240px wide, 36px nav rows (PHASE4 §4).
 *
 * Those numbers are the design, not arbitrary: 36px rows are dense enough that
 * five destinations read as one glanceable list rather than a scrollable menu,
 * and 240px fits the longest label without truncation while leaving the content
 * column its full ~1200px.
 *
 * Hidden below `md`. A 240px rail on a 375px phone leaves 135px of content,
 * which is not a smaller version of this UI — it is a broken one. Mobile gets
 * the same nav inside the top bar's sheet instead.
 */
export function Sidebar() {
    const pathname = usePathname();

    return (
        <nav
            aria-label="Main"
            className="hidden w-60 shrink-0 flex-col border-r border-border bg-surface md:flex"
        >
            {/* Org switcher. Height matches the top bar so the two align into
                one continuous horizontal rule across the whole window. */}
            <div className="flex h-14 items-center border-b border-border px-3">
                <OrganizationSwitcher
                    hidePersonal
                    afterCreateOrganizationUrl="/dashboard"
                    afterSelectOrganizationUrl="/dashboard"
                    appearance={{
                        elements: {
                            // Clerk ships its own light-mode styling. These
                            // overrides are what keep it from being the one
                            // white rectangle in a dark sidebar.
                            rootBox: "w-full",
                            organizationSwitcherTrigger:
                                "w-full justify-between rounded-md px-2 py-1.5 text-text-primary hover:bg-elevated",
                        },
                    }}
                />
            </div>

            <div className="flex-1 overflow-y-auto p-2">
                <ul className="flex flex-col gap-0.5">
                    {NAV_ITEMS.map((item) => {
                        const active = isActivePath(item.href, pathname);
                        return (
                            <li key={item.href}>
                                <Link
                                    href={item.href}
                                    // Announces the current page to screen
                                    // readers. Colour alone is not a state.
                                    aria-current={active ? "page" : undefined}
                                    className={cn(
                                        "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors duration-150 ease-swift",
                                        active
                                            ? "bg-accent-subtle text-accent-solid"
                                            : "text-text-secondary hover:bg-elevated hover:text-text-primary",
                                    )}
                                >
                                    <item.icon
                                        // 1.5, never Lucide's default 2. At 2px
                                        // the icons out-weigh 13px label text
                                        // and the rail reads as heavy.
                                        strokeWidth={1.5}
                                        className="size-4 shrink-0"
                                        aria-hidden
                                    />
                                    {item.label}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border p-2">
                <UserButton
                    appearance={{ elements: { rootBox: "shrink-0" } }}
                    // Without this the avatar menu links to Clerk's hosted
                    // account page and the user leaves the dashboard entirely.
                    userProfileMode="modal"
                />
                <ThemeToggle />
            </div>
        </nav>
    );
}
