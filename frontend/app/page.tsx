import { auth } from "@clerk/nextjs/server";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";

/**
 * Public landing page.
 *
 * The redirect happens on the SERVER, before any HTML reaches the browser. The
 * client-side alternative — render the page, then useEffect into router.push —
 * shows a signed-in user the marketing copy for a frame first, which is the
 * flash every "why does my app blink on load" question is about.
 *
 * Phase 4 keeps this deliberately thin. Marketing is not this phase's job, and
 * PHASE4 §8 is explicit that no marketing style skill is invoked mid-build.
 */
export default async function LandingPage() {
    const { userId } = await auth();
    if (userId) redirect("/dashboard");

    return (
        <div className="flex min-h-dvh flex-col bg-background">
            <header className="flex h-14 items-center justify-between px-4 md:px-8">
                <span className="text-sm font-semibold tracking-tight text-text-primary">
                    RAG SaaS
                </span>
                <nav className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/sign-in">Sign in</Link>} />
                    <Button size="sm" nativeButton={false} render={<Link href="/sign-up">Get started</Link>} />
                </nav>
            </header>

            <main className="flex flex-1 items-center justify-center px-4 py-16">
                <div className="flex max-w-2xl flex-col items-center gap-6 text-center">
                    <h1 className="text-2xl font-semibold tracking-tight text-balance text-text-primary">
                        A chatbot that only answers from{" "}
                        <span className="text-accent-solid">your</span> documents.
                    </h1>
                    <p className="max-w-[60ch] text-md text-text-secondary">
                        Upload your PDFs, get an embeddable assistant that cites
                        its sources — and refuses to guess when the answer is
                        not in them.
                    </p>
                    <Button size="lg" nativeButton={false} render={<Link href="/sign-up">
                        Get started
                        <ArrowRight strokeWidth={1.5} data-icon="inline-end" />
                    </Link>} />
                </div>
            </main>

            <footer className="px-4 py-6 text-center text-xs text-text-tertiary md:px-8">
                Built as a learning project. Free stack, swappable providers.
            </footer>
        </div>
    );
}
