import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { CommandPalette } from "@/components/command-palette";
import { Sidebar } from "@/components/shell/sidebar";
import { TopBar } from "@/components/shell/top-bar";

/**
 * The application shell.
 *
 * `(dashboard)` is a ROUTE GROUP: the parentheses keep it out of the URL, so
 * this layout wraps /dashboard/* without anything living at /(dashboard). The
 * point is that the marketing page and the sign-in screens sit outside it and
 * do not pay for a sidebar they never show.
 *
 * Because Next preserves layouts across navigations within the group, the
 * sidebar and top bar mount ONCE. Moving between pages re-renders only the
 * <main> below — no nav flash, no re-fetch of the usage pill, and the command
 * palette's open state survives a route change.
 */
export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    // THE auth gate for the whole dashboard. Deliberately here and not in
    // proxy.ts: a layout is on the render path of every page beneath it no
    // matter how the request was routed, whereas middleware guards a spelling
    // of the URL. See the comment in proxy.ts.
    //
    // Redirects to sign-in when there is no session.
    const { orgId } = await auth.protect();

    // Every backend resource is org-scoped (Phase 2's `require_org`), so a
    // session with no active org would render this shell and then 403 on every
    // request inside it. Send them to pick or create one first.
    //
    // A UX gate, NOT the security boundary. The browser is never trusted for
    // org identity — the API re-reads org_id from the verified Clerk token on
    // every call and ignores anything the client sends.
    if (!orgId) redirect("/select-org");

    return (
        <CommandPalette>
            {/* h-dvh, not h-screen. On mobile Safari `100vh` is the viewport
                WITHOUT the browser chrome, so a full-height layout ends up
                scrolled under the address bar. `dvh` tracks the real one. */}
            <div className="flex h-dvh overflow-hidden bg-background">
                <Sidebar />

                {/* min-w-0 on the column, so a wide table inside <main> scrolls
                    within its own container instead of stretching this flex
                    child and pushing the sidebar off-screen. */}
                <div className="flex min-w-0 flex-1 flex-col">
                    <TopBar />
                    <main className="flex-1 overflow-y-auto">
                        <div className="mx-auto w-full max-w-[1200px] px-4 py-6 md:px-8 md:py-8">
                            {children}
                        </div>
                    </main>
                </div>
            </div>
        </CommandPalette>
    );
}
