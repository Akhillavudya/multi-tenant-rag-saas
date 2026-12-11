import { cn } from "@/lib/utils";

interface PageHeaderProps {
    title: string;
    description?: string;
    /** Primary actions, right-aligned. Wraps below the title on narrow screens
     *  rather than squeezing the heading into two words per line. */
    actions?: React.ReactNode;
    className?: string;
}

/**
 * The heading block at the top of every page.
 *
 * Exists so the <h1> is defined in exactly one place. Every page having its own
 * heading markup is how an app ends up with two <h1>s on one screen (invalid,
 * and a screen-reader "what is this page?" question with two answers) or with
 * `text-2xl` on one page and `text-xl` on the next.
 *
 * A Server Component — no state, no handlers — so it adds nothing to the
 * client bundle.
 */
export function PageHeader({
    title,
    description,
    actions,
    className,
}: PageHeaderProps) {
    return (
        <div
            className={cn(
                "mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
                className,
            )}
        >
            <div className="flex min-w-0 flex-col gap-1">
                <h1 className="text-lg font-semibold tracking-tight text-text-primary">
                    {title}
                </h1>
                {description && (
                    // max-w in ch: caps the line at roughly 75 characters
                    // regardless of font size. Long measures are the reason
                    // dashboard copy goes unread.
                    <p className="max-w-[75ch] text-sm text-text-secondary">
                        {description}
                    </p>
                )}
            </div>

            {actions && (
                <div className="flex shrink-0 items-center gap-2">{actions}</div>
            )}
        </div>
    );
}
