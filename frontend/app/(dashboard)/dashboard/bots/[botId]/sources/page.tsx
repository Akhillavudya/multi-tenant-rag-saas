"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
    DocumentList,
    useDocuments,
    type UploadingFile,
} from "@/components/sources/document-list";
import { UploadZone } from "@/components/sources/upload-zone";
import { toast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { ApiError, describeApiError } from "@/lib/api";
import { isPlanLimitDetail } from "@/lib/api-types";

/**
 * Sources tab: upload documents, watch them get indexed, delete them.
 *
 * A Client Component page because it is the meeting point of two pieces of
 * client state — the in-flight uploads and the polled document list — and an
 * upload has to move a file from one to the other. The tab title comes from
 * the bot layout's generateMetadata (client pages cannot export metadata).
 *
 * `useParams` rather than the `params` prop: in a Client Component the prop is
 * a Promise that would need React's `use()`; the hook is already resolved.
 */
export default function SourcesPage() {
    const { botId } = useParams<{ botId: string }>();
    const api = useApi();
    const { documents, loadError, upsert, remove, retry } = useDocuments(botId);
    const [uploads, setUploads] = useState<UploadingFile[]>([]);
    const router = useRouter();

    const readyCount = documents?.filter((doc) => doc.status === "ready").length ?? 0;
    const lastReadyCount = useRef<number | null>(null);

    // The worker flips the bot from DRAFT to READY when its first document
    // finishes, but the bot layout (name + "Upload a document…" line) was
    // rendered on the server before that and stays mounted across tabs.
    // router.refresh() re-runs the Server Components for this URL and merges
    // the result in WITHOUT resetting client state — the list, the polling and
    // in-flight uploads all survive. Only on an increase, and never on the
    // first load (null), so it costs one request per finished document.
    useEffect(() => {
        if (documents === null) return;
        const previous = lastReadyCount.current;
        lastReadyCount.current = readyCount;
        if (previous !== null && readyCount > previous) router.refresh();
    }, [documents, readyCount, router]);

    async function uploadOne(file: File) {
        const key = crypto.randomUUID();
        setUploads((prev) => [{ key, filename: file.name }, ...prev]);

        try {
            const record = await api.uploadDocument(botId, file);
            // Hand the row to the polled list. Its status is PENDING, which
            // switches polling on by itself — no "start polling" call.
            upsert(record);
        } catch (error) {
            toast.add({
                type: "error",
                title: `Couldn't upload ${file.name}`,
                description: uploadErrorMessage(error),
            });
        } finally {
            setUploads((prev) => prev.filter((upload) => upload.key !== key));
        }
    }

    function handleFiles(files: File[]) {
        // In parallel: the browser caps concurrent connections per host
        // (~6 on HTTP/1.1) by itself, and each upload settles independently,
        // so one bad file never blocks the rest.
        for (const file of files) void uploadOne(file);
    }

    return (
        <div className="flex flex-col gap-6">
            <section aria-labelledby="upload-heading" className="flex flex-col gap-3">
                <h2 id="upload-heading" className="sr-only">
                    Upload documents
                </h2>
                <UploadZone onFiles={handleFiles} />
            </section>

            <section aria-labelledby="documents-heading" className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between gap-3">
                    <h2
                        id="documents-heading"
                        className="text-base font-semibold text-text-primary"
                    >
                        Documents
                    </h2>
                    {documents && documents.length > 0 && (
                        <p className="tabular text-xs text-text-tertiary">
                            {documents.length} total ·{" "}
                            {readyCount} ready
                        </p>
                    )}
                </div>
                <DocumentList
                    documents={documents}
                    uploads={uploads}
                    loadError={loadError}
                    onRetry={retry}
                    onDelete={(doc) => void remove(doc)}
                />
            </section>
        </div>
    );
}

function uploadErrorMessage(error: unknown): string {
    // The document cap is a STOCK limit: deleting a document frees a slot, so
    // the message says so instead of only pointing at the upgrade button.
    if (
        error instanceof ApiError &&
        isPlanLimitDetail(error.detail) &&
        "limit" in error.detail
    ) {
        return `Your plan allows ${error.detail.limit} documents. Delete one or upgrade under Billing.`;
    }
    return describeApiError(error);
}
