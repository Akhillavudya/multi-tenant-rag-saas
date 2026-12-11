"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * Theme provider for the whole dashboard.
 *
 * Exists as a wrapper (rather than using next-themes directly in layout.tsx)
 * for one hard reason: app/layout.tsx is a Server Component, and next-themes
 * is a client library that uses context + localStorage. A Server Component
 * cannot render it. This file carries the "use client" boundary so the layout
 * can stay a Server Component and keep streaming.
 *
 * The settings below are not stylistic. See app/globals.css:
 *   - shadcn's components are all written against `.dark`
 *   - PHASE4 §3 specifies `data-theme`
 * Writing both keeps either selector working, so no component has to know
 * which convention it was authored under.
 */
export function ThemeProvider({
    children,
    ...props
}: ComponentProps<typeof NextThemesProvider>) {
    return (
        <NextThemesProvider
            // Both, deliberately. See above.
            attribute={["class", "data-theme"]}
            // Dark is the designed default (PHASE4 §1), so a first-time visitor
            // with no OS preference detected lands on the palette we tuned.
            defaultTheme="dark"
            // Respect the OS until the user makes an explicit choice. Once they
            // pick, next-themes stores it and stops following the system.
            enableSystem
            // Suppresses colour transitions *during the switch only*. Without
            // it, every element with a `transition` animates its colour
            // independently and the flip looks like a slow smear rather than a
            // cut. It does not disable animation anywhere else.
            disableTransitionOnChange
            {...props}
        >
            {children}
        </NextThemesProvider>
    );
}
