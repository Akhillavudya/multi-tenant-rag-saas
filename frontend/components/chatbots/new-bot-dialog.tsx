"use client";

import { Plus } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ChatbotCreate } from "@/lib/api-types";

/** Mirrors `ChatbotCreate` in backend/app/api/schemas.py. The server is still
 *  the authority — these exist so the common mistake is caught before a
 *  round-trip, not instead of the server's own check. */
const NAME_MAX = 120;
const PROMPT_MAX = 8_000;

interface NewBotDialogProps {
    /**
     * Called with validated input. Deliberately returns nothing: the dialog
     * closes immediately and the grid owns the optimistic insert and any
     * rollback. If this awaited the API, the user would stare at a spinner in
     * a modal — the exact wait optimistic UI exists to remove.
     */
    onCreate: (input: ChatbotCreate) => void;
    /** Names already taken in this org. The server enforces uniqueness (409);
     *  checking here just means the common case gets an inline message
     *  instead of a card that appears and then vanishes. */
    existingNames: readonly string[];
    /** Rendered as the trigger. Defaults to the "New bot" button; the
     *  first-run empty state passes its own larger call to action. */
    trigger?: React.ReactElement;
}

/**
 * The "New bot" form: a name and optional instructions.
 *
 * Two fields only. Everything else a bot has — embedding model, dimension,
 * public key, status — is decided by the server, and asking for it here would
 * either be ignored or let a client pick a vector dimension the index cannot
 * store.
 */
export function NewBotDialog({
    onCreate,
    existingNames,
    trigger,
}: NewBotDialogProps) {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("");
    const [systemPrompt, setSystemPrompt] = useState("");
    const [error, setError] = useState<string | null>(null);

    // useId, not hardcoded ids: two dialogs on one page (header button and the
    // empty state) would otherwise share id="bot-name" and every <label
    // htmlFor> would point at whichever input rendered first.
    const nameId = useId();
    const promptId = useId();
    const errorId = useId();

    function reset() {
        setName("");
        setSystemPrompt("");
        setError(null);
    }

    function handleOpenChange(next: boolean) {
        setOpen(next);
        // Clear on close, not on open, so reopening never flashes last
        // attempt's text for a frame before the reset lands.
        if (!next) reset();
    }

    function validate(trimmedName: string): string | null {
        if (!trimmedName) return "Give your bot a name.";
        if (trimmedName.length > NAME_MAX) {
            return `Keep the name under ${NAME_MAX} characters.`;
        }
        const taken = existingNames.some(
            (existing) => existing.toLowerCase() === trimmedName.toLowerCase(),
        );
        if (taken) return `You already have a bot called “${trimmedName}”.`;
        return null;
    }

    function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        // A <form> rather than an onClick on the button, so Enter in the name
        // field submits — keyboard users get it for free, no key handler.
        event.preventDefault();

        const trimmedName = name.trim();
        const problem = validate(trimmedName);
        if (problem) {
            setError(problem);
            return;
        }

        const trimmedPrompt = systemPrompt.trim();
        onCreate({
            name: trimmedName,
            // Send null, not "", for "no instructions". The backend treats
            // null as "use the default grounded prompt"; an empty string would
            // be stored as a deliberate, empty instruction.
            system_prompt: trimmedPrompt ? trimmedPrompt : null,
        });
        handleOpenChange(false);
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger
                render={
                    trigger ?? (
                        <Button>
                            <Plus strokeWidth={1.5} aria-hidden />
                            New bot
                        </Button>
                    )
                }
            />

            <DialogContent className="sm:max-w-md">
                <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
                    <DialogHeader>
                        {/* Required by Base UI / WAI-ARIA: a dialog without an
                            accessible name is announced as just "dialog". */}
                        <DialogTitle>New chatbot</DialogTitle>
                        <DialogDescription>
                            It answers only from the documents you upload next.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor={nameId}
                            className="text-sm font-medium text-text-primary"
                        >
                            Name
                        </label>
                        <Input
                            id={nameId}
                            value={name}
                            onChange={(event) => {
                                setName(event.target.value);
                                // Clear the error as soon as they start fixing
                                // it — a message that lingers after the cause
                                // is gone reads as a second, new problem.
                                if (error) setError(null);
                            }}
                            placeholder="Support assistant"
                            maxLength={NAME_MAX}
                            autoComplete="off"
                            autoFocus
                            aria-invalid={error ? true : undefined}
                            aria-describedby={error ? errorId : undefined}
                            className="h-9"
                        />
                        {error && (
                            // role="alert" so a screen reader hears the
                            // problem without having to hunt for it.
                            <p id={errorId} role="alert" className="text-xs text-error">
                                {error}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor={promptId}
                            className="text-sm font-medium text-text-primary"
                        >
                            Instructions{" "}
                            <span className="font-normal text-text-tertiary">
                                (optional)
                            </span>
                        </label>
                        <Textarea
                            id={promptId}
                            value={systemPrompt}
                            onChange={(event) => setSystemPrompt(event.target.value)}
                            placeholder="Be friendly and brief. Answer as our support team."
                            maxLength={PROMPT_MAX}
                            rows={4}
                            className="max-h-48"
                        />
                        <p className="text-xs text-text-tertiary">
                            Tone and role only. The bot always stays grounded in
                            your documents and says so when it doesn&apos;t know.
                        </p>
                    </div>

                    <DialogFooter>
                        <DialogClose render={<Button type="button" variant="ghost" />}>
                            Cancel
                        </DialogClose>
                        <Button type="submit">Create bot</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
