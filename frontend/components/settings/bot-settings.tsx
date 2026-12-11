"use client";

import { Check, Copy, KeyRound, RotateCw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { ApiAbortError, ApiError, describeApiError } from "@/lib/api";
import type { Chatbot, Providers } from "@/lib/api-types";

/** Mirrors the backend's `ChatbotUpdate` limits, so the form refuses what the
 *  API would 422 before the request is even sent. */
const NAME_MAX = 120;
const PROMPT_MAX = 8000;

/** Human names for the factory's provider ids. A missing entry falls back to
 *  the raw id, so a provider added on the backend still appears, just less
 *  prettily. That is the price of never hardcoding the list itself. */
const PROVIDER_LABEL: Record<string, string> = {
    gemini: "Google Gemini",
    groq: "Groq (open-weight models)",
    ollama: "Ollama (self-hosted)",
    anthropic: "Anthropic Claude",
    openai: "OpenAI",
};

type LoadState =
    | { kind: "loading" }
    | { kind: "error"; message: string }
    | { kind: "ready"; bot: Chatbot; providers: Providers | null };

/**
 * Per-bot settings (PHASE4 4.5).
 *
 * Every section saves on its own, with its own button, rather than one big
 * "Save all" at the bottom. The backend PATCH is partial by design (see
 * `ChatbotUpdate`), so a model change never re-sends a stale system prompt
 * from a form someone left open in another tab.
 *
 * After each save `router.refresh()` re-runs the bot layout's server fetch,
 * so the page header (name, persona) updates without a full reload.
 */
export function BotSettings({ chatbotId }: { chatbotId: string }) {
    const api = useApi();
    const [state, setState] = useState<LoadState>({ kind: "loading" });

    useEffect(() => {
        const controller = new AbortController();
        Promise.all([
            api.getChatbot(chatbotId, controller.signal),
            // The picker degrades to "default only" if this fails. Settings
            // that won't open because a dropdown's options failed would be
            // the worse outcome.
            api.getProviders(controller.signal).catch(() => null),
        ])
            .then(([bot, providers]) => setState({ kind: "ready", bot, providers }))
            .catch((error: unknown) => {
                if (controller.signal.aborted || error instanceof ApiAbortError) return;
                setState({ kind: "error", message: describeApiError(error) });
            });
        return () => controller.abort();
    }, [api, chatbotId]);

    if (state.kind === "loading") return <SettingsSkeleton />;
    if (state.kind === "error") {
        return (
            <p role="alert" className="text-sm text-error">
                {state.message}
            </p>
        );
    }

    const onSaved = (bot: Chatbot) =>
        setState((prev) => (prev.kind === "ready" ? { ...prev, bot } : prev));

    return (
        <div className="flex max-w-3xl flex-col gap-6">
            <GeneralSection bot={state.bot} onSaved={onSaved} />
            <ModelSection bot={state.bot} providers={state.providers} onSaved={onSaved} />
            <WidgetKeySection bot={state.bot} onSaved={onSaved} />
            <DangerZone bot={state.bot} />
        </div>
    );
}

// --------------------------------------------------------------------------
// General: name + system prompt
// --------------------------------------------------------------------------

function GeneralSection({ bot, onSaved }: { bot: Chatbot; onSaved: (bot: Chatbot) => void }) {
    const api = useApi();
    const router = useRouter();
    const nameId = useId();
    const promptId = useId();
    const [name, setName] = useState(bot.name);
    const [prompt, setPrompt] = useState(bot.system_prompt ?? "");
    const [saving, setSaving] = useState(false);

    const trimmedName = name.trim();
    const dirty = trimmedName !== bot.name || prompt.trim() !== (bot.system_prompt ?? "");

    async function save(event: React.FormEvent) {
        event.preventDefault();
        if (!dirty || !trimmedName) return;
        setSaving(true);
        try {
            const updated = await api.updateChatbot(bot.id, {
                name: trimmedName,
                // Empty string → null: "no instructions" is the absence of
                // one, and the backend treats null as "use the default persona".
                system_prompt: prompt.trim() || null,
            });
            onSaved(updated);
            router.refresh();
            toast.add({
                type: "success",
                title: "Saved",
                description: "The next answer in the playground uses the new instructions.",
            });
        } catch (error) {
            toast.add({ type: "error", title: "Couldn't save", description: describeApiError(error) });
        } finally {
            setSaving(false);
        }
    }

    return (
        <Card>
            <form onSubmit={save} className="flex flex-col gap-4">
                <CardHeader>
                    <CardTitle>
                        <h2>Name and instructions</h2>
                    </CardTitle>
                    <CardDescription>
                        Instructions set tone and role. The bot still answers only from your
                        documents, and says so when they don&apos;t cover a question.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                        <label htmlFor={nameId} className="text-sm font-medium text-text-primary">
                            Name
                        </label>
                        <Input
                            id={nameId}
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            maxLength={NAME_MAX}
                            required
                            aria-invalid={!trimmedName ? true : undefined}
                            className="h-9 max-w-sm"
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label htmlFor={promptId} className="text-sm font-medium text-text-primary">
                            Instructions
                        </label>
                        <Textarea
                            id={promptId}
                            value={prompt}
                            onChange={(event) => setPrompt(event.target.value)}
                            maxLength={PROMPT_MAX}
                            rows={6}
                            placeholder="You are Acme's support assistant. Be friendly and brief."
                            className="max-h-80"
                        />
                        <p className="tabular text-xs text-text-tertiary">
                            {prompt.length.toLocaleString()} / {PROMPT_MAX.toLocaleString()}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <Button type="submit" disabled={!dirty || !trimmedName || saving}>
                            {saving ? "Saving…" : "Save changes"}
                        </Button>
                        <Link
                            href={`/dashboard/bots/${bot.id}/playground`}
                            className="text-sm text-accent-solid underline-offset-4 hover:underline"
                        >
                            Try it in the playground
                        </Link>
                    </div>
                </CardContent>
            </form>
        </Card>
    );
}

// --------------------------------------------------------------------------
// Model picker
// --------------------------------------------------------------------------

function ModelSection({
    bot,
    providers,
    onSaved,
}: {
    bot: Chatbot;
    providers: Providers | null;
    onSaved: (bot: Chatbot) => void;
}) {
    const api = useApi();
    const selectId = useId();
    const current = typeof bot.model_overrides.llm_provider === "string"
        ? bot.model_overrides.llm_provider
        : "";
    const [value, setValue] = useState(current);
    const [saving, setSaving] = useState(false);

    async function save() {
        setSaving(true);
        // Keep any other override keys; only `llm_provider` is this form's.
        const { llm_provider: _previous, ...rest } = bot.model_overrides;
        void _previous;
        try {
            const updated = await api.updateChatbot(bot.id, {
                model_overrides: value ? { ...rest, llm_provider: value } : rest,
            });
            onSaved(updated);
            toast.add({
                type: "success",
                title: "Model updated",
                description: "Takes effect on the next message. No redeploy needed.",
            });
        } catch (error) {
            setValue(current);
            toast.add({ type: "error", title: "Couldn't change the model", description: describeApiError(error) });
        } finally {
            setSaving(false);
        }
    }

    const llm = providers?.llm;
    const defaultLabel = llm
        ? `Default: ${labelFor(llm.default)}${llm.fallback ? `, falls back to ${labelFor(llm.fallback)}` : ""}`
        : "Default";

    return (
        <Card>
            <CardHeader>
                <CardTitle>
                    <h2>Language model</h2>
                </CardTitle>
                <CardDescription>
                    Which model writes the answers. Retrieval and citations work the same with
                    every model. A pinned model gets no automatic fallback.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex flex-1 flex-col gap-1.5">
                    <label htmlFor={selectId} className="text-sm font-medium text-text-primary">
                        Model provider
                    </label>
                    <select
                        id={selectId}
                        value={value}
                        onChange={(event) => setValue(event.target.value)}
                        className="min-h-11 rounded-md border border-input bg-surface px-3 text-sm text-text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-9"
                    >
                        <option value="">{defaultLabel}</option>
                        {llm?.available.map((name) => (
                            <option key={name} value={name}>
                                {labelFor(name)}
                            </option>
                        ))}
                    </select>
                </div>
                <Button onClick={() => void save()} disabled={value === current || saving}>
                    {saving ? "Saving…" : "Use this model"}
                </Button>
            </CardContent>
        </Card>
    );
}

function labelFor(name: string): string {
    return PROVIDER_LABEL[name] ?? name;
}

// --------------------------------------------------------------------------
// Widget key
// --------------------------------------------------------------------------

function WidgetKeySection({ bot, onSaved }: { bot: Chatbot; onSaved: (bot: Chatbot) => void }) {
    const api = useApi();
    const [copied, setCopied] = useState(false);
    const [open, setOpen] = useState(false);
    const [rotating, setRotating] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timer = window.setTimeout(() => setCopied(false), 2000);
        return () => window.clearTimeout(timer);
    }, [copied]);

    async function copy() {
        try {
            await navigator.clipboard.writeText(bot.public_key);
            setCopied(true);
        } catch {
            // Clipboard refused (insecure context, embedded browser). The key
            // is selectable text, so the manual path still works.
        }
    }

    async function rotate() {
        setRotating(true);
        try {
            const updated = await api.rotateChatbotKey(bot.id);
            onSaved(updated);
            setOpen(false);
            toast.add({
                type: "success",
                title: "New key issued",
                description: "The old key has stopped working. Update the snippet on your website.",
            });
        } catch (error) {
            toast.add({
                type: "error",
                title: "Couldn't regenerate the key",
                description:
                    error instanceof ApiError && error.status === 403
                        ? "Only the organization owner can do this."
                        : describeApiError(error),
            });
        } finally {
            setRotating(false);
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>
                    <h2>Widget key</h2>
                </CardTitle>
                <CardDescription>
                    Public by design: it sits in your website&apos;s HTML and only lets visitors
                    chat with this bot. Regenerate it if it&apos;s being used somewhere it
                    shouldn&apos;t be.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                    <code className="min-w-0 flex-1 truncate rounded-md border border-border bg-elevated px-3 py-2 font-mono text-xs text-text-primary">
                        {bot.public_key}
                    </code>
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => void copy()}
                        aria-label="Copy widget key"
                        className="size-11 shrink-0 sm:size-9"
                    >
                        {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                    </Button>
                    <span role="status" aria-live="polite" className="sr-only">
                        {copied ? "Key copied to clipboard" : ""}
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <Dialog open={open} onOpenChange={setOpen}>
                        <DialogTrigger
                            render={
                                <Button variant="outline">
                                    <RotateCw strokeWidth={1.5} aria-hidden />
                                    Regenerate key
                                </Button>
                            }
                        />
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>Regenerate the widget key?</DialogTitle>
                                <DialogDescription>
                                    The current key stops working immediately. The chat bubble on
                                    every site using it goes quiet until you paste the new snippet.
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter>
                                <DialogClose render={<Button type="button" variant="ghost" />}>
                                    Cancel
                                </DialogClose>
                                <Button onClick={() => void rotate()} disabled={rotating}>
                                    <KeyRound strokeWidth={1.5} aria-hidden />
                                    {rotating ? "Regenerating…" : "Regenerate"}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                    <Link
                        href="/dashboard/settings"
                        className="text-sm text-accent-solid underline-offset-4 hover:underline"
                    >
                        Get the embed snippet
                    </Link>
                </div>
            </CardContent>
        </Card>
    );
}

// --------------------------------------------------------------------------
// Danger zone
// --------------------------------------------------------------------------

function DangerZone({ bot }: { bot: Chatbot }) {
    const api = useApi();
    const router = useRouter();
    const confirmId = useId();
    const [open, setOpen] = useState(false);
    const [typed, setTyped] = useState("");
    const [deleting, setDeleting] = useState(false);

    async function remove() {
        setDeleting(true);
        try {
            await api.deleteChatbot(bot.id);
            setOpen(false);
            toast.add({ type: "success", title: `Deleted “${bot.name}”` });
            router.push("/dashboard");
            router.refresh();
        } catch (error) {
            setDeleting(false);
            toast.add({
                type: "error",
                title: "Couldn't delete the chatbot",
                description:
                    error instanceof ApiError && error.status === 403
                        ? "Only the organization owner can delete a chatbot."
                        : describeApiError(error),
            });
        }
    }

    return (
        <Card className="ring-1 ring-error/30">
            <CardHeader>
                <CardTitle>
                    <h2 className="text-error">Delete this chatbot</h2>
                </CardTitle>
                <CardDescription>
                    Removes the bot, its documents, its conversations and its search index. The
                    widget stops answering everywhere. This can&apos;t be undone.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Dialog
                    open={open}
                    onOpenChange={(next) => {
                        setOpen(next);
                        if (!next) setTyped("");
                    }}
                >
                    <DialogTrigger
                        render={
                            <Button variant="destructive">
                                <Trash2 strokeWidth={1.5} aria-hidden />
                                Delete chatbot
                            </Button>
                        }
                    />
                    <DialogContent className="sm:max-w-md">
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                if (typed === bot.name) void remove();
                            }}
                            className="flex flex-col gap-4"
                        >
                            <DialogHeader>
                                <DialogTitle>Delete “{bot.name}”?</DialogTitle>
                                <DialogDescription>
                                    Its documents, conversations and widget go with it. Type the
                                    bot&apos;s name to confirm.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="flex flex-col gap-1.5">
                                <label htmlFor={confirmId} className="text-sm text-text-secondary">
                                    Chatbot name
                                </label>
                                {/* Typing the name, not just clicking OK: the
                                    one deliberate act that stops a muscle-memory
                                    Enter from destroying a week of uploads. */}
                                <Input
                                    id={confirmId}
                                    value={typed}
                                    onChange={(event) => setTyped(event.target.value)}
                                    autoComplete="off"
                                    autoFocus
                                    className="h-9"
                                />
                            </div>
                            <DialogFooter>
                                <DialogClose render={<Button type="button" variant="ghost" />}>
                                    Cancel
                                </DialogClose>
                                <Button
                                    type="submit"
                                    variant="destructive"
                                    disabled={typed !== bot.name || deleting}
                                >
                                    {deleting ? "Deleting…" : "Delete forever"}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </CardContent>
        </Card>
    );
}

function SettingsSkeleton() {
    return (
        <div className="flex max-w-3xl flex-col gap-6" aria-hidden>
            {[40, 24, 24].map((height, i) => (
                <div key={i} className="flex flex-col gap-3 rounded-lg bg-surface p-4">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-80 max-w-full" />
                    <Skeleton className="w-full rounded-md" style={{ height: height * 4 }} />
                </div>
            ))}
        </div>
    );
}
