import type { Citation } from "./api-types";

/**
 * Turning the model's inline `[handbook.pdf p.12]` markers into numbered
 * references, shared by the playground and the conversation viewer.
 *
 * The grounded-answer prompt tells the model to cite with the excerpt header
 * verbatim, in square brackets. That is the right instruction for accuracy (a
 * verbatim label is checkable), and the wrong thing to show a reader: three
 * filenames inside one sentence make it unreadable. So the label becomes a
 * superscript number, and the chip under the answer with the same number
 * carries the filename.
 *
 * **Numbered by first appearance in the answer, not by the citation list.**
 * The `done` frame's citation list is in retrieval order and only arrives at
 * the end. Numbering by appearance means a marker's number is fixed the
 * moment it streams in and never changes afterwards, because text only ever
 * grows at the end. Numbering by list order would renumber every marker
 * when the stream finished, a visible flicker at the exact moment someone
 * starts reading.
 */

/** A marker is a bracketed span containing something filename-shaped.
 *  `[sic]`, `[1]` or `[optional]` in ordinary prose is left alone. */
const MARKER_RE = /\[([^\[\]\n]{1,200})\]/g;
const FILENAME_RE = /\S+\.[A-Za-z0-9]{2,5}\b/;

export type AnswerPart =
    | { kind: "text"; text: string }
    | { kind: "ref"; number: number; label: string };

export interface ParsedAnswer {
    parts: AnswerPart[];
    /** Every distinct label, in the order its number was assigned. */
    labels: string[];
}

export function parseAnswer(content: string, streaming = false): ParsedAnswer {
    // While streaming, an opening bracket with no close yet is a marker
    // mid-arrival. Hiding the fragment avoids "[acme-sec" flashing as raw
    // text for a few frames before it turns into a superscript.
    const visible = streaming ? stripOpenMarker(content) : content;

    const parts: AnswerPart[] = [];
    const numbers = new Map<string, number>();
    let cursor = 0;

    for (const match of visible.matchAll(MARKER_RE)) {
        const label = match[1].trim();
        if (!FILENAME_RE.test(label)) continue;

        const start = match.index ?? 0;
        if (start > cursor) parts.push({ kind: "text", text: visible.slice(cursor, start) });

        const key = normalise(label);
        let number = numbers.get(key);
        if (number === undefined) {
            number = numbers.size + 1;
            numbers.set(key, number);
        }
        parts.push({ kind: "ref", number, label });
        cursor = start + match[0].length;
    }
    if (cursor < visible.length) parts.push({ kind: "text", text: visible.slice(cursor) });

    return { parts: tidySpaces(parts), labels: [...numbers.keys()] };
}

export interface NumberedCitation extends Citation {
    /** Superscript number used in the answer; null if retrieved but not cited. */
    number: number | null;
}

/**
 * Line up the server's citation list with the numbers used in the text.
 *
 * Cited sources come first, in number order; sources that were retrieved but
 * never cited follow, unnumbered. Matching is exact on the label first, then
 * falls back to the filename, because models paraphrase page ranges
 * ("p.1" for "pp.1-2") far more often than they misname a file.
 */
export function numberCitations(
    citations: Citation[],
    labels: string[],
): NumberedCitation[] {
    const remaining = [...citations];
    const cited: NumberedCitation[] = [];

    labels.forEach((label, index) => {
        const position = findMatch(remaining, label);
        if (position === -1) return;
        const [citation] = remaining.splice(position, 1);
        cited.push({ ...citation, number: index + 1 });
    });

    return [...cited, ...remaining.map((citation) => ({ ...citation, number: null }))];
}

function findMatch(citations: Citation[], label: string): number {
    const key = normalise(label);
    const exact = citations.findIndex((c) => normalise(c.citation) === key);
    if (exact !== -1) return exact;
    return citations.findIndex((c) => key.startsWith(normalise(c.source)));
}

function normalise(label: string): string {
    return label.replace(/\s+/g, " ").trim().toLowerCase();
}

function stripOpenMarker(content: string): string {
    const open = content.lastIndexOf("[");
    return open > content.lastIndexOf("]") ? content.slice(0, open) : content;
}

/** "refunds take 5 days [a.pdf p.1]." renders as "…5 days¹." — drop the
 *  space the model put before the bracket so the superscript hugs its word. */
function tidySpaces(parts: AnswerPart[]): AnswerPart[] {
    return parts.map((part, index) => {
        const next = parts[index + 1];
        if (part.kind === "text" && next?.kind === "ref") {
            return { ...part, text: part.text.replace(/[ \t]+$/, "") };
        }
        return part;
    });
}
