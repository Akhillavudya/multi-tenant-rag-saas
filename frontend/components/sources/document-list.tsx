"use client";

import { AlertCircle, CheckCircle2, FileText, Loader2, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { ApiAbortError, describeApiError as describeError } from "@/lib/api";
import {
    TERMINAL_DOCUMENT_STATUSES,
    type DocumentRecord,
    type DocumentStatus,
} from "@/lib/api-types";
import { cn } from "@/lib/utils";

/** How often to re-ask while anything is still pending/processing. Ingestion
 *  of a typical PDF takes a few seconds, so 2s shows progress without
 *  hammering the API. */
const POLL_INTERVAL_MS = 2_000;

// --------------------------------------------------------------------------
// Data: load, poll, mutate
// --------------------------------------------------------------------------

export interface DocumentsState {
    /** null while the first load is in flight. */
    documents: DocumentRecord[] | null;
    loadError: string | null;
    /** Insert or replace by id — the server returns the EXISTING row when the
     *  same bytes are uploaded twice, so "insert" alone would duplicate it. */
    upsert: (document: DocumentRecord) => void;
    /** Optimistic delete with rollback. */
    remove: (document: DocumentRecord) => Promise<void>;
    retry: () => void;
}

/**
 * The document list for one bot, kept fresh by polling.
 *
 * Polling, and only while something is unfinished: once every document is
 * READY or FAILED, no request is made at all until the next upload.
 *
 * A setTimeout chain, not setInterval. setInterval fires on schedule even if
 * the previous request has not come back, so a slow API gets a pile-up of
 * overlapping requests whose responses land out of order. Scheduling the next
 * tick only after the current one finishes makes that impossible.
 */
export function useDocuments(chatbotId: string): DocumentsState {
    const api = useApi();
    const [documents, setDocuments] = useState<DocumentRecord[] | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);

    // Bumped on every local change (upload landed, delete clicked). A poll
    // that STARTED before the change returns a list that does not know about
    // it; applying that list would make a just-uploaded row vanish for one
    // tick, or a just-deleted row reappear. Such responses are discarded.
    const localVersion = useRef(0);

    // Initial load (and "Try again").
    useEffect(() => {
        const controller = new AbortController();
        api.listDocuments(chatbotId, controller.signal)
            .then((fresh) => {
                setDocuments(fresh);
                setLoadError(null);
            })
            .catch((error: unknown) => {
                if (controller.signal.aborted || error instanceof ApiAbortError) return;
                setLoadError(describeError(error));
            });
        return () => controller.abort();
    }, [api, chatbotId, attempt]);

    const hasUnfinished =
        documents?.some((doc) => !TERMINAL_DOCUMENT_STATUSES.includes(doc.status)) ?? false;

    // Polling. Depends on the boolean, not on `documents`, so it starts when
    // the first unfinished doc appears and stops when the last one finishes —
    // rather than tearing down and restarting on every status change.
    useEffect(() => {
        if (!hasUnfinished) return;

        const controller = new AbortController();
        let timer: ReturnType<typeof setTimeout> | undefined;

        async function tick() {
            // A background tab gains nothing from fresh statuses; skip the
            // request and check again next interval.
            if (document.visibilityState === "visible") {
                const versionAtStart = localVersion.current;
                try {
                    const fresh = await api.listDocuments(chatbotId, controller.signal);
                    if (localVersion.current === versionAtStart) setDocuments(fresh);
                } catch {
                    // Transient failure: keep the last known list and try
                    // again next tick. A toast every 2s would be worse than
                    // a status that is briefly stale.
                }
            }
            if (!controller.signal.aborted) timer = setTimeout(tick, POLL_INTERVAL_MS);
        }

        timer = setTimeout(tick, POLL_INTERVAL_MS);
        return () => {
            controller.abort();
            clearTimeout(timer);
        };
    }, [api, chatbotId, hasUnfinished]);

    const upsert = useCallback((incoming: DocumentRecord) => {
        localVersion.current += 1;
        setDocuments((prev) => {
            const list = prev ?? [];
            const exists = list.some((doc) => doc.id === incoming.id);
            return exists
                ? list.map((doc) => (doc.id === incoming.id ? incoming : doc))
                : [incoming, ...list];
        });
    }, []);

    const remove = useCallback(
        async (target: DocumentRecord) => {
            localVersion.current += 1;
            // Remember the position so a rollback puts it back where it was,
            // not at the top — a row that jumps on failure looks like new data.
            let index = -1;
            setDocuments((prev) => {
                const list = prev ?? [];
                index = list.findIndex((doc) => doc.id === target.id);
                return list.filter((doc) => doc.id !== target.id);
            });

            try {
                await api.deleteDocument(chatbotId, target.id);
                toast.add({ type: "success", title: `Deleted ${target.filename}` });
            } catch (error) {
                localVersion.current += 1;
                setDocuments((prev) => {
                    const list = [...(prev ?? [])];
                    list.splice(index === -1 ? 0 : index, 0, target);
                    return list;
                });
                toast.add({
                    type: "error",
                    title: `Couldn't delete ${target.filename}`,
                    description: describeError(error),
                });
            }
        },
        [api, chatbotId],
    );

    const retry = useCallback(() => {
        setLoadError(null);
        setDocuments(null);
        setAttempt((n) => n + 1);
    }, []);

    return { documents, loadError, upsert, remove, retry };
}

// --------------------------------------------------------------------------
// View
// --------------------------------------------------------------------------

/** A file the browser is still sending. Not a DocumentRecord: it has no
 *  server id yet, and pretending otherwise invites a delete of a row that
 *  does not exist. */
export interface UploadingFile {
    key: string;
    filename: string;
}

interface DocumentListProps {
    documents: DocumentRecord[] | null;
    uploads: UploadingFile[];
    loadError: string | null;
    onRetry: () => void;
    onDelete: (document: DocumentRecord) => void;
}

export function DocumentList({
    documents,
    uploads,
    loadError,
    onRetry,
    onDelete,
}: DocumentListProps) {
    const [confirming, setConfirming] = useState<DocumentRecord | null>(null);

    if (loadError) {
        return (
            <div
                role="alert"
                className="flex flex-col items-start gap-3 rounded-lg bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
            >
                <p className="text-sm text-text-secondary">
                    Couldn&apos;t load documents. {loadError}
                </p>
                <Button variant="outline" onClick={onRetry}>
                    Try again
                </Button>
            </div>
        );
    }

    if (!documents) return <ListSkeleton />;

    if (documents.length === 0 && uploads.length === 0) {
        return (
            <p className="rounded-lg bg-surface px-4 py-6 text-center text-sm text-text-secondary">
                No documents yet. Your bot can only answer from what you upload
                — start with an FAQ, a handbook, or a product guide.
            </p>
        );
    }

    return (
        <>
            <ul className="flex flex-col gap-1" aria-label="Documents">
                {uploads.map((upload) => (
                    <Row
                        key={upload.key}
                        filename={upload.filename}
                        status={<StatusText kind="uploading" />}
                    />
                ))}

                {documents.map((doc) => (
                    <Row
                        key={doc.id}
                        filename={doc.filename}
                        status={<DocumentStatusText document={doc} />}
                        action={
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => setConfirming(doc)}
                                aria-label={`Delete ${doc.filename}`}
                                className="size-11 text-text-tertiary hover:text-error sm:size-7"
                            >
                                <Trash2 strokeWidth={1.5} aria-hidden />
                            </Button>
                        }
                    />
                ))}
            </ul>

            <Dialog
                open={confirming !== null}
                onOpenChange={(open) => {
                    if (!open) setConfirming(null);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete this document?</DialogTitle>
                        <DialogDescription>
                            <span className="font-medium text-text-primary">
                                {confirming?.filename}
                            </span>{" "}
                            and its {confirming?.chunk_count ?? 0} indexed passages
                            will be removed. The bot stops answering from it
                            immediately.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                if (confirming) onDelete(confirming);
                                setConfirming(null);
                            }}
                        >
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

function Row({
    filename,
    status,
    action,
}: {
    filename: string;
    status: React.ReactNode;
    action?: React.ReactNode;
}) {
    return (
        <li className="flex items-center gap-3 rounded-lg bg-surface px-4 py-3">
            <FileText strokeWidth={1.5} className="size-4 shrink-0 text-text-tertiary" aria-hidden />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="truncate text-sm font-medium text-text-primary" title={filename}>
                    {filename}
                </p>
                {status}
            </div>
            {action}
        </li>
    );
}

function DocumentStatusText({ document }: { document: DocumentRecord }) {
    const kind = document.status;
    if (kind === "ready") {
        const parts = [plural(document.chunk_count, "passage")];
        if (document.pages) parts.push(plural(document.pages, "page"));
        return <StatusText kind="ready" detail={parts.join(" · ")} />;
    }
    if (kind === "failed") {
        // The real reason, verbatim. Backend errors here are written for the
        // user ("scanned PDF has no text layer") and most are self-fixable —
        // a generic "Upload failed" would hide the fix.
        return (
            <StatusText
                kind="failed"
                detail={document.error ?? "Processing failed for an unknown reason."}
            />
        );
    }
    return <StatusText kind={kind} />;
}

function plural(count: number, noun: string): string {
    return `${count.toLocaleString()} ${noun}${count === 1 ? "" : "s"}`;
}

type StatusKind = DocumentStatus | "uploading";

const STATUS_COPY: Record<StatusKind, string> = {
    uploading: "Uploading…",
    pending: "Queued",
    processing: "Reading and indexing…",
    ready: "Ready",
    failed: "Failed",
};

function StatusText({ kind, detail }: { kind: StatusKind; detail?: string }) {
    const busy = kind === "uploading" || kind === "pending" || kind === "processing";
    return (
        // aria-live: a screen-reader user hears "Ready" when indexing finishes,
        // instead of having to re-read the list to find out.
        <p
            aria-live="polite"
            className={cn(
                "flex min-w-0 items-center gap-1.5 text-xs",
                kind === "failed" ? "text-error" : "text-text-tertiary",
            )}
        >
            {busy && (
                <Loader2
                    strokeWidth={1.5}
                    className="size-3 shrink-0 animate-spin motion-reduce:animate-none"
                    aria-hidden
                />
            )}
            {kind === "ready" && (
                <CheckCircle2 strokeWidth={1.5} className="size-3 shrink-0 text-success" aria-hidden />
            )}
            {kind === "failed" && (
                <AlertCircle strokeWidth={1.5} className="size-3 shrink-0" aria-hidden />
            )}
            <span className={cn(kind === "ready" && "text-text-secondary")}>
                {STATUS_COPY[kind]}
            </span>
            {detail && (
                <span className={cn("min-w-0", kind === "failed" ? "break-words" : "truncate")}>
                    · {detail}
                </span>
            )}
        </p>
    );
}

function ListSkeleton() {
    return (
        <div className="flex flex-col gap-1" aria-hidden>
            {[0, 1, 2].map((index) => (
                <div key={index} className="flex items-center gap-3 rounded-lg bg-surface px-4 py-3">
                    <Skeleton className="size-4" />
                    <div className="flex flex-1 flex-col gap-1.5">
                        <Skeleton className="h-4 w-1/3" />
                        <Skeleton className="h-3 w-1/5" />
                    </div>
                </div>
            ))}
        </div>
    );
}
