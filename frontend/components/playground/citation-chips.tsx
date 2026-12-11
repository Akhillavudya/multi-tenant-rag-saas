"use client";

import { FileText } from "lucide-react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { NumberedCitation } from "@/lib/citations";

/**
 * The sources behind one answer, as chips: "1 · handbook.pdf · p. 4".
 *
 * This is the product's trust signal (PHASE4 4.3). An answer with a visible
 * source can be checked in five seconds; one without asks the reader to take
 * it on faith, which is exactly what a grounded bot is supposed to remove.
 *
 * The number matches the superscript in the answer text (see
 * `lib/citations.ts`). Sources that were retrieved but never cited come last,
 * without a number: still worth showing, because "what did the bot read?" is
 * the first question when an answer is wrong.
 *
 * Each chip is a <button> only so it can take keyboard focus and show its
 * tooltip to keyboard users too. It performs no action yet; a source preview
 * panel is a later polish item.
 */
export function CitationChips({ citations }: { citations: NumberedCitation[] }) {
    if (citations.length === 0) return null;

    return (
        <div className="flex flex-col gap-1.5">
            <p className="text-xs text-text-tertiary">Sources</p>
            <ul className="flex flex-wrap gap-1.5" aria-label="Sources for this answer">
                {citations.map((citation) => (
                    // Label + document id: the same document can be cited
                    // twice for different pages, so document_id alone is not
                    // unique, and the label alone is not stable across answers.
                    <li key={`${citation.citation}-${citation.document_id}`}>
                        <Tooltip>
                            <TooltipTrigger
                                render={
                                    <button
                                        type="button"
                                        // min-h, not h: a long filename truncates
                                        // instead of wrapping, but the chip must
                                        // never clip text vertically.
                                        className="flex min-h-7 max-w-64 items-center gap-1.5 rounded-sm bg-elevated px-2 text-xs text-text-secondary outline-none transition-colors duration-150 ease-swift hover:bg-overlay hover:text-text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                                    />
                                }
                            >
                                {citation.number !== null ? (
                                    <span className="tabular font-mono font-medium text-accent-solid">
                                        {citation.number}
                                    </span>
                                ) : (
                                    <FileText strokeWidth={1.5} className="size-3 shrink-0" aria-hidden />
                                )}
                                <span className="truncate">{citation.source}</span>
                                {pageLabel(citation) && (
                                    <span className="tabular shrink-0 text-text-tertiary">
                                        · {pageLabel(citation)}
                                    </span>
                                )}
                            </TooltipTrigger>
                            <TooltipContent>
                                <span className="flex flex-col gap-0.5">
                                    <span className="font-medium">{citation.source}</span>
                                    <span className="opacity-70">
                                        {pageLabel(citation) ?? "No page information"}
                                        {citation.score !== null &&
                                            ` · relevance ${citation.score.toFixed(2)}`}
                                        {citation.number === null && " · retrieved, not cited"}
                                    </span>
                                </span>
                            </TooltipContent>
                        </Tooltip>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/** "p. 4", "pp. 4–6", or null for formats without pages (TXT, Markdown). */
function pageLabel({ page_start, page_end }: NumberedCitation): string | null {
    if (page_start === null) return null;
    if (page_end === null || page_end === page_start) return `p. ${page_start}`;
    return `pp. ${page_start}–${page_end}`;
}
