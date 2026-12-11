"use client";

import { UploadCloud } from "lucide-react";
import { useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

/** Mirrors SUPPORTED_SUFFIXES in backend/app/core/extraction.py and
 *  max_upload_bytes in backend/app/config.py. A convenience copy: the server
 *  re-checks both, so drifting here costs a slower error, never a hole. */
const ACCEPTED_SUFFIXES = [".pdf", ".docx", ".txt", ".md"] as const;
const MAX_BYTES = 25 * 1024 * 1024;

interface UploadZoneProps {
    /** Receives only files that passed the local checks. */
    onFiles: (files: File[]) => void;
    disabled?: boolean;
}

/**
 * Drag-and-drop file upload, with a real button for everyone else.
 *
 * Drag-and-drop is mouse-only by nature, so it can never be the only way in:
 * the "Choose files" button opens the native picker and is reachable by
 * keyboard and touch. Both routes end in the same `accept()` function, so the
 * validation cannot differ by how the file arrived.
 */
export function UploadZone({ onFiles, disabled = false }: UploadZoneProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const hintId = useId();
    const [dragging, setDragging] = useState(false);

    // dragenter/dragleave fire again for every CHILD element the pointer
    // crosses, so a boolean flips off the moment you pass over the icon. A
    // counter of entered-minus-left elements is zero only when the pointer has
    // genuinely left the zone.
    const dragDepth = useRef(0);

    function accept(fileList: FileList | null) {
        if (!fileList || fileList.length === 0) return;

        const accepted: File[] = [];
        const rejected: string[] = [];

        for (const file of Array.from(fileList)) {
            const problem = checkFile(file);
            if (problem) rejected.push(`${file.name}: ${problem}`);
            else accepted.push(file);
        }

        if (rejected.length > 0) {
            toast.add({
                type: "error",
                title:
                    rejected.length === 1
                        ? "1 file skipped"
                        : `${rejected.length} files skipped`,
                description: rejected.join(" · "),
            });
        }
        if (accepted.length > 0) onFiles(accepted);
    }

    function handleDragEnter(event: React.DragEvent) {
        if (disabled || !hasFiles(event)) return;
        event.preventDefault();
        dragDepth.current += 1;
        setDragging(true);
    }

    function handleDragOver(event: React.DragEvent) {
        if (disabled || !hasFiles(event)) return;
        // Without preventDefault on dragover the browser treats the zone as
        // "not a drop target", and dropping opens the PDF in the tab instead —
        // navigating away from the dashboard.
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
    }

    function handleDragLeave() {
        if (disabled) return;
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) setDragging(false);
    }

    function handleDrop(event: React.DragEvent) {
        if (disabled) return;
        event.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        accept(event.dataTransfer.files);
    }

    return (
        <div
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={cn(
                "flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center transition-colors duration-150 ease-swift",
                dragging
                    ? "border-accent-solid bg-accent-subtle"
                    : "border-input bg-surface",
                disabled && "opacity-60",
            )}
        >
            <span
                className={cn(
                    "flex size-10 items-center justify-center rounded-md bg-elevated transition-transform duration-150 ease-swift motion-reduce:transition-none",
                    dragging ? "scale-110 text-accent-solid" : "text-text-secondary",
                )}
                aria-hidden
            >
                <UploadCloud strokeWidth={1.5} className="size-5" />
            </span>

            <div className="flex flex-col gap-1">
                <p className="text-base font-medium text-text-primary">
                    {dragging ? "Drop to upload" : "Drag files here"}
                </p>
                <p id={hintId} className="text-xs text-text-tertiary">
                    PDF, DOCX, TXT or Markdown · up to 25 MB each
                </p>
            </div>

            <Button
                type="button"
                variant="outline"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
                aria-describedby={hintId}
                className="min-h-11 sm:min-h-8"
            >
                Choose files
            </Button>

            {/* Visually hidden, not display:none: some browsers refuse to open
                the picker for a display:none input. It is out of the tab
                order because the button above is its accessible stand-in. */}
            <input
                ref={inputRef}
                type="file"
                multiple
                accept={ACCEPTED_SUFFIXES.join(",")}
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(event) => {
                    accept(event.target.files);
                    // Reset so choosing the SAME file again still fires
                    // onChange — e.g. retrying after a failed upload.
                    event.target.value = "";
                }}
            />
        </div>
    );
}

/** Dragging selected text or a link over the page also fires drag events; only
 *  react to drags that actually carry files. */
function hasFiles(event: React.DragEvent): boolean {
    return Array.from(event.dataTransfer.types).includes("Files");
}

function checkFile(file: File): string | null {
    const dot = file.name.lastIndexOf(".");
    const suffix = dot === -1 ? "" : file.name.slice(dot).toLowerCase();
    if (!(ACCEPTED_SUFFIXES as readonly string[]).includes(suffix)) {
        return "unsupported type";
    }
    if (file.size === 0) return "file is empty";
    if (file.size > MAX_BYTES) return "larger than 25 MB";
    return null;
}
