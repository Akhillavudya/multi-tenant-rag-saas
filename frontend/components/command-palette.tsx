"use client";

import { LogOut, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Command,
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from "@/components/ui/command";
import { NAV_ITEMS } from "@/lib/navigation";

interface CommandPaletteContextValue {
    open: boolean;
    setOpen: (open: boolean) => void;
}

const CommandPaletteContext = createContext<CommandPaletteContextValue | null>(null);

/**
 * Lets anything in the tree open the palette — the top bar's search box, an
 * empty state's "try Cmd+K" hint, a keyboard shortcut. Context rather than
 * prop-drilling because the openers and the dialog are on opposite sides of
 * the layout tree and share no useful ancestor besides this one.
 */
export function useCommandPalette(): CommandPaletteContextValue {
    const value = useContext(CommandPaletteContext);
    if (!value) {
        throw new Error("useCommandPalette must be used inside <CommandPalette>");
    }
    return value;
}

export function CommandPalette({ children }: { children: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    const router = useRouter();
    const { setTheme } = useTheme();
    const { signOut } = useClerk();

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            // metaKey on macOS, ctrlKey elsewhere. Checking both rather than
            // sniffing the platform means one branch, and it still works for
            // the Mac user on an external PC keyboard.
            const isShortcut =
                event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey);
            if (!isShortcut) return;

            // Ctrl+K is Chrome's "focus the address bar and search" and Cmd+K
            // is a link shortcut in some editors. Once we claim it, we must
            // claim it fully — a palette that opens AND jumps focus to the
            // browser chrome is worse than no palette.
            event.preventDefault();
            setOpen((current) => !current);
        }

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    /**
     * Every command closes the palette FIRST, then acts.
     *
     * Order matters: navigating while the dialog is still open leaves it
     * covering the page it just navigated to, and Base UI's focus trap keeps
     * the keyboard inside a dialog whose contents are now stale.
     */
    const run = useCallback((action: () => void) => {
        setOpen(false);
        action();
    }, []);

    const value = useMemo(() => ({ open, setOpen }), [open]);

    return (
        <CommandPaletteContext.Provider value={value}>
            {children}

            <CommandDialog
                open={open}
                onOpenChange={setOpen}
                title="Command palette"
                description="Search pages and run actions"
            >
                {/* `CommandDialog` is only the dialog box. `Command` is cmdk's root:
                    it owns the search/filter store that CommandInput and every
                    CommandItem subscribe to. Without it they read an undefined
                    store and the page crashes ("reading 'subscribe'"). */}
                <Command>
                    <CommandInput placeholder="Type a command or search…" />
                    <CommandList>
                        <CommandEmpty>No results.</CommandEmpty>

                        {/* CommandItem must live inside a CommandGroup — cmdk uses
                        the group for its heading and filtering bookkeeping. */}
                        <CommandGroup heading="Go to">
                            {NAV_ITEMS.map((item) => (
                                <CommandItem
                                    key={item.href}
                                    // cmdk matches against `value`, not the rendered
                                    // children, so the keywords have to be folded in
                                    // here for "billing" to find "Usage".
                                    value={`${item.label} ${item.keywords.join(" ")}`}
                                    onSelect={() => run(() => router.push(item.href))}
                                >
                                    <item.icon strokeWidth={1.5} />
                                    {item.label}
                                </CommandItem>
                            ))}
                        </CommandGroup>

                        <CommandSeparator />

                        <CommandGroup heading="Theme">
                            <CommandItem
                                value="theme dark night"
                                onSelect={() => run(() => setTheme("dark"))}
                            >
                                <Moon strokeWidth={1.5} />
                                Dark
                            </CommandItem>
                            <CommandItem
                                value="theme light day"
                                onSelect={() => run(() => setTheme("light"))}
                            >
                                <Sun strokeWidth={1.5} />
                                Light
                            </CommandItem>
                            <CommandItem
                                value="theme system auto os"
                                onSelect={() => run(() => setTheme("system"))}
                            >
                                <Monitor strokeWidth={1.5} />
                                System
                            </CommandItem>
                        </CommandGroup>

                        <CommandSeparator />

                        <CommandGroup heading="Account">
                            <CommandItem
                                value="sign out log out logout"
                                onSelect={() =>
                                    run(() => void signOut({ redirectUrl: "/" }))
                                }
                            >
                                <LogOut strokeWidth={1.5} />
                                Sign out
                            </CommandItem>
                        </CommandGroup>
                    </CommandList>
                </Command>
            </CommandDialog>
        </CommandPaletteContext.Provider>
    );
}
