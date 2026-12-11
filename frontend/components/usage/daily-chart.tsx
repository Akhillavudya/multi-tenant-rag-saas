"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatShortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Point {
    date: string;
    messages: number;
}

const PLOT_HEIGHT_PX = 160;

/**
 * Questions per day, as a column chart. One series, so no legend.
 *
 * Plain HTML rather than a chart library. One series of at most 90 columns
 * needs a flex row and some percentages. Recharts would add ~100 kB to the
 * bundle to draw the same thing, and its default styling would then need
 * undoing to match the design tokens.
 *
 * Built to the `dataviz` mark spec: columns capped at 24px with the leftover
 * width left as air, 4px rounded tops square at the baseline, a 2px gap,
 * hairline gridlines at "nice" values, and the accent as the only data colour
 * (validated for contrast on both theme surfaces).
 *
 * Interaction: hovering a column, or focusing the chart and using the arrow
 * keys, shows that day's value. The tooltip never gates information, because
 * the "Show as table" view carries every number too.
 */
export function DailyChart({ days }: { days: Point[] }) {
    const [active, setActive] = useState<number | null>(null);
    const [showTable, setShowTable] = useState(false);
    const tableId = useId();

    const max = niceMax(Math.max(0, ...days.map((d) => d.messages)));
    const ticks = [max, max / 2, 0];
    const total = days.reduce((sum, d) => sum + d.messages, 0);
    const point = active !== null ? days[active] : null;

    function handleKey(event: React.KeyboardEvent) {
        const last = days.length - 1;
        const current = active ?? last;
        const next =
            event.key === "ArrowLeft" ? Math.max(0, current - 1)
            : event.key === "ArrowRight" ? Math.min(last, current + 1)
            : event.key === "Home" ? 0
            : event.key === "End" ? last
            : null;
        if (next === null) return;
        event.preventDefault();
        setActive(next);
    }

    return (
        <div className="flex flex-col gap-3">
            <div className="flex gap-2">
                {/* Y-axis labels. Recessive: tertiary text, tabular figures. */}
                <div
                    className="tabular relative shrink-0 text-right text-xs text-text-tertiary"
                    style={{ height: PLOT_HEIGHT_PX, width: `${String(max).length + 1}ch` }}
                    aria-hidden
                >
                    {/* Each label centred ON its gridline (top 0/50/100%),
                        not distributed beside it with flex. */}
                    {ticks.map((tick, index) => (
                        <span
                            key={tick}
                            className="absolute right-0 -translate-y-1/2 leading-none"
                            style={{ top: `${(index / (ticks.length - 1)) * 100}%` }}
                        >
                            {tick}
                        </span>
                    ))}
                </div>

                <div className="relative min-w-0 flex-1">
                    {/* Gridlines: 1px solid, one step off the surface. */}
                    <div
                        className="pointer-events-none absolute inset-x-0 top-0 flex flex-col justify-between"
                        style={{ height: PLOT_HEIGHT_PX }}
                        aria-hidden
                    >
                        {ticks.map((tick) => (
                            <div key={tick} className="h-px bg-border" />
                        ))}
                    </div>

                    <div
                        role="group"
                        tabIndex={0}
                        aria-label={`Messages per day, last ${days.length} days. ${total} in total. Use the left and right arrow keys to read each day.`}
                        onKeyDown={handleKey}
                        onFocus={() => setActive((a) => a ?? days.length - 1)}
                        onBlur={() => setActive(null)}
                        onPointerLeave={() => setActive(null)}
                        className="relative flex items-end gap-[2px] rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                        style={{ height: PLOT_HEIGHT_PX }}
                    >
                        {days.map((day, index) => (
                            // The whole column slot is the hit target, not
                            // the bar: a 2-message day is a 3px-tall bar,
                            // far too small to hover on purpose.
                            <div
                                key={day.date}
                                onPointerEnter={() => setActive(index)}
                                className="flex h-full min-w-0 flex-1 items-end justify-center"
                            >
                                {day.messages > 0 && (
                                    <div
                                        className={cn(
                                            "w-full max-w-6 rounded-t-[4px] bg-accent-solid transition-opacity duration-150 ease-swift",
                                            active !== null && active !== index && "opacity-40",
                                        )}
                                        style={{ height: `${(day.messages / max) * 100}%` }}
                                    />
                                )}
                            </div>
                        ))}

                        {point && active !== null && (
                            <div
                                className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-overlay px-2 py-1 text-xs shadow-lg ring-1 ring-border"
                                style={{ left: `${((active + 0.5) / days.length) * 100}%` }}
                            >
                                {/* Value leads, label follows. */}
                                <span className="tabular font-medium text-text-primary">
                                    {point.messages.toLocaleString()}
                                </span>{" "}
                                <span className="text-text-secondary">
                                    {point.messages === 1 ? "message" : "messages"} · {formatShortDate(point.date)}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="mt-1.5 flex justify-between text-xs text-text-tertiary" aria-hidden>
                        <span>{formatShortDate(days[0].date)}</span>
                        <span>{formatShortDate(days[days.length - 1].date)}</span>
                    </div>

                    {total === 0 && (
                        <p className="absolute inset-x-0 top-12 text-center text-sm text-text-tertiary">
                            No messages in the last {days.length} days
                        </p>
                    )}
                </div>
            </div>

            {/* Announces the arrow-key readout; the visual tooltip alone is
                silent to a screen reader. */}
            <p role="status" aria-live="polite" className="sr-only">
                {point ? `${formatShortDate(point.date)}: ${point.messages} messages` : ""}
            </p>

            <Button
                variant="ghost"
                size="sm"
                className="self-start"
                aria-expanded={showTable}
                aria-controls={tableId}
                onClick={() => setShowTable((v) => !v)}
            >
                {showTable ? "Hide table" : "Show as table"}
            </Button>

            {showTable && (
                <div id={tableId} className="max-h-72 overflow-y-auto rounded-md border border-border">
                    <table className="w-full text-sm">
                        <caption className="sr-only">Messages per day</caption>
                        <thead className="sticky top-0 bg-surface text-left text-xs text-text-tertiary">
                            <tr>
                                <th scope="col" className="px-3 py-2 font-medium">Date (UTC)</th>
                                <th scope="col" className="px-3 py-2 text-right font-medium">Messages</th>
                            </tr>
                        </thead>
                        <tbody>
                            {[...days].reverse().map((day) => (
                                <tr key={day.date} className="border-t border-border">
                                    <td className="px-3 py-1.5 text-text-secondary">{formatShortDate(day.date)}</td>
                                    <td className="tabular px-3 py-1.5 text-right text-text-primary">
                                        {day.messages.toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

/** Round the axis top up to 1, 2 or 5 × 10ⁿ (and keep it even so the middle
 *  gridline is a whole number). An axis ending at "37" makes every bar
 *  harder to estimate; one ending at "40" does not. */
function niceMax(value: number): number {
    if (value <= 2) return 2;
    const magnitude = 10 ** Math.floor(Math.log10(value));
    for (const step of [1, 2, 5, 10]) {
        const candidate = step * magnitude;
        if (candidate >= value) return candidate % 2 === 0 ? candidate : candidate * 2;
    }
    return 10 * magnitude;
}
