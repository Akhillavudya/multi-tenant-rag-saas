"use client";

import { ChevronRight, Menu, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useState, useSyncExternalStore } from "react";

import { useCommandPalette } from "@/components/command-palette";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { UsagePill } from "@/components/shell/usage-pill";
import { breadcrumbsFor, isActivePath, NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/**
 * Reads a value that legitimately differs between server and client.
 *
 * useSyncExternalStore is the React-sanctioned way to do this: the third
 * argument is the server snapshot, so React renders "Ctrl" during SSR, then
 * reconciles to the client snapshot during hydration WITHOUT a mismatch
 * warning and without the extra render a useState+useEffect pair would cost.
 *
 * The subscribe function is a no-op because the platform never changes
 * mid-session — there is nothing to subscribe to.
 */
const noopSubscribe = () => () => {};
const isMacClient = () => /mac|iphone|ipad/i.test(navigator.userAgent);
const isMacServer = () => false;

export function TopBar() {
    const pathname = usePathname();
    const { setOpen } = useCommandPalette();
    const crumbs = breadcrumbsFor(pathname);

    const isMac = useSyncExternalStore(noopSubscribe, isMacClient, isMacServer);
    const modifier = isMac ? "⌘" : "Ctrl";

    return (
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background px-3 md:px-4">
            <MobileNav pathname={pathname} />

            {/* min-w-0 lets the flex child actually shrink, which is what makes
                `truncate` work on the crumb below. Without it the breadcrumb
                pushes the pill off-screen instead of clipping. */}
            <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
                <ol className="flex items-center gap-1 text-sm">
                    {crumbs.map((crumb, index) => {
                        const isLast = index === crumbs.length - 1;
                        return (
                            <Fragment key={crumb.href}>
                                {index > 0 && (
                                    <ChevronRight
                                        strokeWidth={1.5}
                                        className="size-3.5 shrink-0 text-text-tertiary"
                                        aria-hidden
                                    />
                                )}
                                <li className="min-w-0">
                                    {isLast ? (
                                        // The current page is not a link. A
                                        // link to where you already are is a
                                        // dead control.
                                        <span
                                            aria-current="page"
                                            className="block truncate text-text-primary"
                                        >
                                            {crumb.label}
                                        </span>
                                    ) : (
                                        <Link
                                            href={crumb.href}
                                            className="block truncate text-text-tertiary transition-colors duration-150 ease-swift hover:text-text-primary"
                                        >
                                            {crumb.label}
                                        </Link>
                                    )}
                                </li>
                            </Fragment>
                        );
                    })}
                </ol>
            </nav>

            <div className="flex shrink-0 items-center gap-2">
                <UsagePill />

                <Button
                    variant="outline"
                    onClick={() => setOpen(true)}
                    className="h-8 gap-2 border-border bg-elevated px-2.5 text-text-tertiary hover:text-text-primary"
                    aria-keyshortcuts="Meta+K Control+K"
                >
                    <Search strokeWidth={1.5} data-icon="inline-start" />
                    <span className="hidden sm:inline">Search</span>
                    {/* Advertising the shortcut on the control that performs it
                        is the whole reason anyone learns it exists. */}
                    <kbd className="hidden rounded border border-border bg-surface px-1.5 py-0.5 text-[11px] text-text-tertiary sm:inline">
                        {modifier}K
                    </kbd>
                </Button>
            </div>
        </header>
    );
}

/**
 * The sidebar's contents, in a slide-over, for viewports below `md`.
 *
 * Duplicating the nav list here would be the bug lib/navigation.ts exists to
 * prevent — both render from NAV_ITEMS.
 */
function MobileNav({ pathname }: { pathname: string }) {
    const [open, setOpen] = useState(false);

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
                render={
                    <Button
                        variant="ghost"
                        size="icon"
                        // 44px tap target on touch, per the mobile baseline.
                        className="size-11 shrink-0 md:hidden"
                        aria-label="Open navigation"
                    >
                        <Menu strokeWidth={1.5} />
                    </Button>
                }
            />
            <SheetContent side="left" className="w-64 bg-surface p-0">
                <SheetHeader className="h-14 justify-center border-b border-border px-4">
                    <SheetTitle className="text-sm">Navigation</SheetTitle>
                </SheetHeader>
                <ul className="flex flex-col gap-0.5 p-2">
                    {NAV_ITEMS.map((item) => {
                        const active = isActivePath(item.href, pathname);
                        return (
                            <li key={item.href}>
                                <Link
                                    href={item.href}
                                    aria-current={active ? "page" : undefined}
                                    // Closed here rather than in an effect on
                                    // `pathname`. Same result, one render
                                    // fewer, and it is the event that actually
                                    // caused the change — an effect watching
                                    // the URL is an inference about it.
                                    onClick={() => setOpen(false)}
                                    className={cn(
                                        "flex h-11 items-center gap-2.5 rounded-md px-2.5 text-sm",
                                        active
                                            ? "bg-accent-subtle text-accent-solid"
                                            : "text-text-secondary hover:bg-elevated hover:text-text-primary",
                                    )}
                                >
                                    <item.icon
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
                <div className="border-t border-border p-2">
                    <ThemeToggle />
                </div>
            </SheetContent>
        </Sheet>
    );
}
