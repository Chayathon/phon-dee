"use client";

import type { CSSProperties } from "react";
import type { MonthFlow } from "@/app/actions/dashboard/dashboard.types";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { thaiMonth, thaiShortMonth } from "@/lib/date";
import { baht, bahtCompact } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SectionCard } from "./section-card";

type SeriesKey = "collected" | "overdue" | "scheduled";

/** Hatched fill for money not due yet — reads as "planned" without a new hue. */
const HATCH: CSSProperties = {
    backgroundImage:
        "repeating-linear-gradient(135deg, color-mix(in oklab, var(--muted-foreground) 55%, transparent) 0 1px, transparent 1px 5px)",
};

/** Bottom-to-top stacking order. */
const SERIES: {
    key: SeriesKey;
    label: string;
    className: string;
    style?: CSSProperties;
}[] = [
    { key: "collected", label: "รับชำระแล้ว", className: "bg-primary" },
    { key: "overdue", label: "ค้างชำระ", className: "bg-destructive" },
    {
        key: "scheduled",
        label: "รอครบกำหนด",
        className: "bg-muted-foreground/15",
        style: HATCH,
    },
];

const TICKS = 4;

/** Round the axis top up to 1 / 2 / 2.5 / 5 × 10ⁿ per tick. */
function niceTop(max: number) {
    if (max <= 0) return 0;
    const raw = max / TICKS;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
    return step * TICKS;
}

const total = (m: MonthFlow) => m.collected + m.overdue + m.scheduled;

export function CashFlowChart({
    flow,
    currentMonth,
}: {
    flow: MonthFlow[];
    /** "YYYY-MM" */
    currentMonth: string;
}) {
    const top = niceTop(Math.max(...flow.map(total)));
    const past = flow.filter((m) => m.month < currentMonth);
    const average =
        past.length > 0
            ? past.reduce((s, m) => s + m.collected, 0) / past.length
            : 0;

    return (
        <SectionCard
            title="ยอดรับชำระรายเดือน"
            description={`ย้อนหลัง ${past.length} เดือนถึงเดือนนี้`}
            aside={
                <div className="grid shrink-0 justify-items-end gap-0.5 text-right">
                    <span className="text-xs text-muted-foreground">
                        รับเฉลี่ยต่อเดือน
                    </span>
                    <span className="font-semibold tabular-nums">
                        {baht(average)}
                    </span>
                </div>
            }
        >
            <div className="grid gap-3 px-5 pb-5">
                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {SERIES.map((s) => (
                        <li key={s.key} className="flex items-center gap-1.5">
                            <span
                                aria-hidden
                                className={cn(
                                    "size-2.5 rounded-[3px]",
                                    s.className,
                                )}
                                style={s.style}
                            />
                            {s.label}
                        </li>
                    ))}
                </ul>

                <div className="flex">
                    {/* Y axis */}
                    <div
                        aria-hidden
                        className="relative mb-6 h-40 w-12 shrink-0"
                    >
                        {Array.from({ length: TICKS + 1 }, (_, i) => (
                            <span
                                key={i}
                                className="absolute right-2 translate-y-1/2 text-[11px] text-muted-foreground tabular-nums"
                                style={{ bottom: `${(i / TICKS) * 100}%` }}
                            >
                                {top > 0
                                    ? bahtCompact((top / TICKS) * i)
                                    : i === 0
                                      ? "฿0"
                                      : ""}
                            </span>
                        ))}
                    </div>

                    <div className="relative min-w-0 flex-1">
                        {/* Gridlines */}
                        <div
                            aria-hidden
                            className="pointer-events-none absolute inset-x-0 top-0 h-40"
                        >
                            {Array.from({ length: TICKS + 1 }, (_, i) => (
                                <div
                                    key={i}
                                    className={cn(
                                        "absolute inset-x-0 border-t",
                                        i === 0
                                            ? "border-foreground/20"
                                            : "border-dashed border-border",
                                    )}
                                    style={{ bottom: `${(i / TICKS) * 100}%` }}
                                />
                            ))}
                        </div>

                        <div className="relative flex gap-1 sm:gap-2">
                            {flow.map((m) => (
                                <MonthBar
                                    key={m.month}
                                    month={m}
                                    top={top}
                                    current={m.month === currentMonth}
                                />
                            ))}
                        </div>

                        {top === 0 && (
                            <p className="absolute inset-x-0 top-16 text-center text-sm text-muted-foreground">
                                ยังไม่มีงวดผ่อนชำระในช่วงนี้
                            </p>
                        )}
                    </div>
                </div>

                <FlowTable flow={flow} />
            </div>
        </SectionCard>
    );
}

function MonthBar({
    month,
    top,
    current,
}: {
    month: MonthFlow;
    top: number;
    current: boolean;
}) {
    const sum = total(month);
    const height = top > 0 ? (sum / top) * 100 : 0;
    const iso = `${month.month}-01`;

    return (
        <Tooltip>
            <TooltipTrigger
                aria-label={thaiMonth(iso)}
                className={cn(
                    "group/bar flex min-w-0 flex-1 cursor-default flex-col items-center rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    current && "bg-muted/70",
                )}
            >
                <div className="flex h-40 w-full items-end justify-center px-0.5 sm:px-1.5">
                    {sum > 0 && (
                        <div
                            className="flex w-full max-w-12 flex-col-reverse gap-0.5 overflow-hidden rounded-t-[4px] transition-opacity group-hover/bar:opacity-80"
                            style={{ height: `${height}%` }}
                        >
                            {SERIES.map(
                                (s) =>
                                    month[s.key] > 0 && (
                                        <div
                                            key={s.key}
                                            className={cn(
                                                "min-h-0.5 basis-0",
                                                s.className,
                                            )}
                                            style={{
                                                ...s.style,
                                                flexGrow: month[s.key],
                                            }}
                                        />
                                    ),
                            )}
                        </div>
                    )}
                </div>
                <span
                    className={cn(
                        "flex h-6 items-center text-[11px] whitespace-nowrap",
                        current
                            ? "font-semibold text-foreground"
                            : "text-muted-foreground",
                    )}
                >
                    {thaiShortMonth(iso)}
                </span>
            </TooltipTrigger>
            <TooltipContent className="block min-w-44 px-3 py-2">
                <p className="mb-1.5 font-semibold">
                    {thaiMonth(iso)}
                    {current && " (เดือนนี้)"}
                </p>
                <dl className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-1">
                    {SERIES.map((s) => (
                        <div key={s.key} className="contents">
                            <span
                                aria-hidden
                                className={cn(
                                    "size-2 rounded-[2px] ring-1 ring-background/30",
                                    s.className,
                                )}
                                style={s.style}
                            />
                            <dt className="opacity-80">{s.label}</dt>
                            <dd className="text-right tabular-nums">
                                {baht(month[s.key])}
                            </dd>
                        </div>
                    ))}
                </dl>
            </TooltipContent>
        </Tooltip>
    );
}

/** The same numbers for screen readers. */
function FlowTable({ flow }: { flow: MonthFlow[] }) {
    return (
        <table className="sr-only">
            <caption>ยอดรับชำระรายเดือน</caption>
            <thead>
                <tr>
                    <th scope="col">เดือน</th>
                    {SERIES.map((s) => (
                        <th key={s.key} scope="col">
                            {s.label}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {flow.map((m) => (
                    <tr key={m.month}>
                        <th scope="row">{thaiMonth(`${m.month}-01`)}</th>
                        {SERIES.map((s) => (
                            <td key={s.key}>{baht(m[s.key])}</td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
