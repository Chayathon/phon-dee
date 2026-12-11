import { thaiShortMonth } from "@/lib/date";
import { cn } from "@/lib/utils";

/** Calendar-style tile for a due date; red when late, amber when due today. */
export function DateTile({
    iso,
    days,
    className,
}: {
    iso: string;
    /** Days until due: negative = overdue, 0 = today. */
    days: number;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "flex size-12 shrink-0 flex-col items-center justify-center rounded-xl leading-none",
                days < 0
                    ? "bg-destructive text-white"
                    : days === 0
                      ? "bg-amber-400 text-amber-950"
                      : "bg-muted text-foreground",
                className,
            )}
        >
            <span className="text-lg font-bold tabular-nums">
                {Number(iso.slice(8, 10))}
            </span>
            <span className="mt-0.5 text-[11px] font-medium opacity-80">
                {thaiShortMonth(iso)}
            </span>
        </div>
    );
}
