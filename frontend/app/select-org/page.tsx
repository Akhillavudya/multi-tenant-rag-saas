import { OrganizationList } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Choose an organization" };

/**
 * The gate between "signed in" and "able to do anything".
 *
 * Every backend resource is org-scoped (Phase 2's `require_org`), so a session
 * with no active organization would load the dashboard and then 403 on every
 * request inside it. proxy.ts redirects here instead, and this page is excluded
 * from that redirect — otherwise it would bounce off itself forever.
 *
 * `hidePersonal` is not cosmetic. Clerk's personal workspace has no
 * organization id, so a user who picked it would be right back in the
 * no-org state this page exists to resolve.
 */
export default async function SelectOrgPage() {
    // Signed in, but not necessarily in an org — that is the whole point of
    // this page. Redirects to sign-in if there is no session at all.
    const { orgId } = await auth.protect();

    // Already has one. Without this, a user who picks an org and then hits
    // Back lands on a chooser for a choice they have already made.
    if (orgId) redirect("/dashboard");

    return (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background p-4">
            <div className="max-w-sm text-center">
                <h1 className="text-lg font-semibold tracking-tight text-text-primary">
                    Choose an organization
                </h1>
                <p className="mt-1 text-sm text-text-secondary">
                    Chatbots, documents, and usage all belong to an
                    organization. Pick one to continue, or create your first.
                </p>
            </div>

            <OrganizationList
                hidePersonal
                afterSelectOrganizationUrl="/dashboard"
                afterCreateOrganizationUrl="/dashboard"
                // Skips the "select or create?" step for a brand-new user who
                // has neither — one less dead end on the very first screen.
                skipInvitationScreen
            />
        </main>
    );
}
