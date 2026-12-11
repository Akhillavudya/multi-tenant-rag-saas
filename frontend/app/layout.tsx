import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { shadcn } from "@clerk/themes";

import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import "./globals.css";

/**
 * next/font downloads these at BUILD time and self-hosts the woff2 alongside
 * our own assets. Nothing is fetched from fonts.googleapis.com at runtime, so
 * there is no third-party round-trip on the critical path and no privacy
 * footgun. `variable` publishes each family as a CSS custom property, which is
 * exactly what globals.css's `--font-sans` / `--font-mono` tokens consume.
 */
const geistSans = Geist({
    subsets: ["latin"],
    variable: "--font-sans",
    display: "swap",
});

const geistMono = Geist_Mono({
    subsets: ["latin"],
    variable: "--font-mono",
    display: "swap",
});

export const metadata: Metadata = {
    title: {
        default: "Multi-Tenant RAG SaaS",
        // Every page sets only its own name; the suffix is appended here once.
        template: "%s · RAG SaaS",
    },
    description:
        "Upload your documents, get a chatbot that answers from them — with citations.",
};

export const viewport: Viewport = {
    // Tells the browser to render native UI (scrollbars, form controls, the
    // address bar on mobile) dark first. Without it, a dark page still gets a
    // white scrollbar track and a white flash between navigations.
    colorScheme: "dark light",
    themeColor: [
        { media: "(prefers-color-scheme: dark)", color: "#0e1015" },
        { media: "(prefers-color-scheme: light)", color: "#f7f8fa" },
    ],
};

export default function RootLayout({
    children,
}: Readonly<{ children: React.ReactNode }>) {
    return (
        // Clerk's own UI is styled from OUR tokens, not from a hardcoded dark
        // palette. `shadcn` is a prebuilt appearance whose every variable is a
        // var(--card) / var(--primary) reference, so it re-resolves when the
        // theme flips — no second source of truth, and no baseTheme to keep in
        // sync with next-themes.
        <ClerkProvider appearance={{ theme: shadcn }}>
            {/*
             * suppressHydrationWarning is required, not optional, and only here.
             * next-themes injects a blocking script that stamps class/data-theme
             * onto <html> before first paint — so the DOM React finds on the
             * client legitimately differs from the server-rendered HTML. Without
             * this, React logs a hydration mismatch on every load. It suppresses
             * the warning for THIS element's attributes only, not the subtree,
             * so real mismatches deeper in the app still surface.
             */}
            <html
                lang="en"
                suppressHydrationWarning
                className={cn(geistSans.variable, geistMono.variable)}
            >
                <body className="font-sans">
                    <ThemeProvider>
                        {/*
                         * Both are context providers that must sit above every
                         * consumer, so they live here rather than in the
                         * dashboard layout — a toast fired from the sign-in
                         * page would otherwise have nowhere to render.
                         *
                         * TooltipProvider shares one open/close timer across
                         * all tooltips: after the first opens, moving to a
                         * neighbour opens instantly instead of re-waiting the
                         * delay. That shared timer is the whole reason it is a
                         * provider and not per-tooltip state.
                         */}
                        <TooltipProvider>
                            <Toaster>{children}</Toaster>
                        </TooltipProvider>
                    </ThemeProvider>
                </body>
            </html>
        </ClerkProvider>
    );
}
