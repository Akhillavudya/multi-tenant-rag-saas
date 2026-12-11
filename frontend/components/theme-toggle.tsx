"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function ThemeToggle() {
    const { resolvedTheme, setTheme } = useTheme();

    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-text-tertiary hover:text-foreground"
                        onClick={() =>
                            setTheme(resolvedTheme === "dark" ? "light" : "dark")
                        }
                        // Icon-only button: without this the accessible name is
                        // empty and a screen reader announces just "button".
                        // Deliberately static rather than "Switch to light" —
                        // the server does not know the visitor's theme, so a
                        // dynamic label would be wrong in the first render.
                        aria-label="Toggle theme"
                    >
                        {/*
                         * BOTH icons render; CSS picks one.
                         *
                         * The obvious version — `const [mounted, setMounted] =
                         * useState(false)` plus an effect — is a hydration
                         * workaround that React's compiler now flags
                         * (set-state-in-effect), and it costs an extra render
                         * on every mount. Letting the `dark:` variant choose
                         * means the correct icon is right in the FIRST painted
                         * frame, with no JavaScript involved at all.
                         */}
                        <Sun strokeWidth={1.5} className="hidden dark:block" />
                        <Moon strokeWidth={1.5} className="block dark:hidden" />
                    </Button>
                }
            />
            <TooltipContent>Toggle theme</TooltipContent>
        </Tooltip>
    );
}
