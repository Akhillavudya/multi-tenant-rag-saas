import type { ParsedAnswer } from "@/lib/citations";

/**
 * An assistant answer with its `[file p.N]` markers rendered as superscripts.
 *
 * Still plain text. Each part is a React text node or a <sup>, never HTML from
 * the model, so React's escaping keeps any `<script>` in the output inert. A
 * Markdown renderer would need a parser and a sanitiser for the same safety.
 *
 * Takes the parsed answer rather than the raw string so the caller parses once
 * and shares the same numbering with `CitationChips`.
 */
export function AnswerText({
    parsed,
    streaming = false,
}: {
    parsed: ParsedAnswer;
    streaming?: boolean;
}) {
    return (
        <p className="whitespace-pre-wrap break-words text-base text-text-primary">
            {parsed.parts.map((part, index) =>
                part.kind === "text" ? (
                    part.text
                ) : (
                    <sup
                        key={index}
                        // The visible "2" means nothing read aloud; the label
                        // says which source it is.
                        aria-label={`source ${part.number}: ${part.label}`}
                        title={part.label}
                        className="tabular ml-px font-mono text-[0.6875rem] font-medium text-accent-solid"
                    >
                        {part.number}
                    </sup>
                ),
            )}
            {streaming && (
                <span
                    className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 bg-accent-solid motion-safe:animate-pulse"
                    aria-hidden
                />
            )}
        </p>
    );
}
