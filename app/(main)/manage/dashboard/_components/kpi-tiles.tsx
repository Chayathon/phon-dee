import {
    Banknote,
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
import { baht, bahtCompact, percent } from "@/lib/format";
import { cn } from "@/lib/utils";

export function KpiTiles({ data }: { data: DashboardData }) {
    const { thisMonth, longOverdue, portfolio, capacity } = data;
    const late = longOverdue.amount > 0;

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
            <Kpi icon={Banknote} label="ปล่อยกู้เดือนนี้" value={thisMonth.lent}>
                {thisMonth.newDebts > 0
                    ? `${thisMonth.newDebts} สัญญาใหม่`
                    : "ยังไม่มีสัญญาใหม่"}
                {thisMonth.lastMonthLent > 0 &&
                    ` · เดือนก่อน ${bahtCompact(thisMonth.lastMonthLent)}`}
            </Kpi>
            <Kpi
                icon={CircleAlert}
                label={`ค้างเกิน ${longOverdue.days} วัน`}
                value={longOverdue.amount}
                tone={late ? "danger" : undefined}
            >
                {late
                    ? `${percent(longOverdue.amount, portfolio.outstanding)}% ของยอดคงค้าง · ${longOverdue.debtors} คน`
                    : `ไม่มีงวดค้างเกิน ${longOverdue.days} วัน`}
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

/** Same colours as the overdue status badge. */
const TONES = {
    danger: {
        card: "ring-destructive/40",
        icon: "bg-destructive/10 text-destructive",
        value: "text-destructive",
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
