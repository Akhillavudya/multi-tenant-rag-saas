/**
 * Display formatting shared across dashboard screens.
 *
 * `Intl` formatters are built once at module load. Constructing one is
 * surprisingly expensive (it loads locale data), and a list of 50 rows calling
 * `new Intl.DateTimeFormat()` per cell is measurable jank on a slow laptop.
 * `undefined` locale means "the browser's", so dates read the way the user
 * expects without us shipping a locale picker.
 */

const DATE_TIME = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
});

const SHORT_DATE = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
});

const RELATIVE = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 365 * 24 * 3600],
    ["month", 30 * 24 * 3600],
    ["week", 7 * 24 * 3600],
    ["day", 24 * 3600],
    ["hour", 3600],
    ["minute", 60],
];

/** "3 hours ago", "yesterday", "just now". */
export function formatRelative(iso: string, now: number = Date.now()): string {
    const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
    for (const [unit, size] of UNITS) {
        if (Math.abs(seconds) >= size) return RELATIVE.format(Math.round(seconds / size), unit);
    }
    return "just now";
}

export function formatDateTime(iso: string): string {
    return DATE_TIME.format(new Date(iso));
}

/** For UTC calendar dates ("2026-12-11"): parsed as UTC and shown as UTC, or
 *  a user west of Greenwich would see every bar labelled one day early. */
export function formatShortDate(isoDate: string): string {
    return SHORT_DATE.format(new Date(`${isoDate}T12:00:00Z`));
}

export function formatMs(ms: number): string {
    return ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`;
}
