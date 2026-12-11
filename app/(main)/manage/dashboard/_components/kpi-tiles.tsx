import {
    CalendarClock,
    CircleAlert,
    HandCoins,
    Landmark,
    TrendingDown,
    TrendingUp,
    type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { DashboardData } from "@/app/actions/dashboard/dashboard.types";
import { Card } from "@/components/ui/card";
import { baht } from "@/lib/format";
import { cn } from "@/lib/utils";

export function KpiTiles({ data }: { data: DashboardData }) {
    const { thisMonth, overdue, dueToday, capacity } = data;
    const late = overdue.amount > 0;
    const today = dueToday.amount > 0;

    return (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi
                icon={HandCoins}
                label="รับชำระเดือนนี้"
                value={thisMonth.collected}
            >
                <MonthDelta
                    current={thisMonth.collected}
                    previous={thisMonth.lastMonthCollected}
                />
            </Kpi>
            <Kpi
                icon={CircleAlert}
                label="ค้างชำระ"
                value={overdue.amount}
                tone={late ? "danger" : undefined}
            >
                {late
                    ? `${overdue.installments} งวด จาก ${overdue.debtors} คน`
                    : "ไม่มีงวดค้างชำระ"}
            </Kpi>
            <Kpi
                icon={CalendarClock}
                label="ครบกำหนดวันนี้"
                value={dueToday.amount}
                tone={today ? "warning" : undefined}
            >
                {today
                    ? `${dueToday.installments} งวด จาก ${dueToday.debtors} คน`
                    : "ไม่มีงวดครบกำหนดวันนี้"}
            </Kpi>
            <Kpi
                icon={Landmark}
                label="วงเงินพร้อมปล่อย"
                value={capacity.available}
            >
                {capacity.activeLoans > 0
                    ? `จาก ${capacity.activeLoans} สินเชื่อที่เปิดอยู่`
                    : "ยังไม่มีสินเชื่อที่เปิดใช้งาน"}
            </Kpi>
        </div>
    );
}

/** Same colours as the overdue / due-today status badges. */
const TONES = {
    danger: {
        card: "ring-destructive/40",
        icon: "bg-destructive/10 text-destructive",
        value: "text-destructive",
    },
    warning: {
        card: "ring-amber-400/60",
        icon: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
        value: "text-amber-600 dark:text-amber-400",
    },
};

function Kpi({
    icon: Icon,
    label,
    value,
    tone,
    children,
}: {
    icon: LucideIcon;
    label: string;
    value: number;
    tone?: keyof typeof TONES;
    children: ReactNode;
}) {
    const t = tone && TONES[tone];
    return (
        <Card className={cn("gap-3 rounded-3xl p-4", t?.card)}>
            <div className="flex items-center gap-2">
                <span
                    className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-lg",
                        t?.icon ?? "bg-muted text-muted-foreground",
                    )}
                >
                    <Icon className="size-4" />
                </span>
                <span className="truncate text-muted-foreground">{label}</span>
            </div>
            <p
                className={cn(
                    "truncate text-xl font-bold tracking-tight tabular-nums sm:text-2xl",
                    t?.value,
                )}
            >
                {baht(value)}
            </p>
            <div className="truncate text-xs text-muted-foreground tabular-nums">
                {children}
            </div>
        </Card>
    );
}

function MonthDelta({
    current,
    previous,
}: {
    current: number;
    previous: number;
}) {
    if (previous === 0)
        return <>{current > 0 ? "เดือนก่อนยังไม่มีรายรับ" : "ยังไม่มีรายรับ"}</>;

    const change = Math.round(((current - previous) / previous) * 100);
    const up = change >= 0;
    const Icon = up ? TrendingUp : TrendingDown;
    return (
        <span className="flex min-w-0 items-center gap-1">
            <Icon
                className={cn(
                    "size-3.5 shrink-0",
                    up
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-destructive",
                )}
            />
            <span
                className={cn(
                    "font-medium",
                    up
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-destructive",
                )}
            >
                {up ? "+" : ""}
                {change}%
            </span>
            <span className="truncate">จากเดือนก่อน</span>
        </span>
    );
}
