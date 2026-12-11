import type { DashboardData } from "@/app/actions/dashboard/dashboard.types";
import type { DebtDisplayStatus } from "@/components/debt/status-badge";
import { InstallmentProgress } from "@/components/debt/installment-progress";
import { Separator } from "@/components/ui/separator";
import { baht, percent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SectionCard } from "./section-card";

const STATUSES: { key: DebtDisplayStatus; label: string; dot: string }[] = [
    { key: "overdue", label: "ค้างชำระ", dot: "bg-destructive" },
    { key: "today", label: "ชำระวันนี้", dot: "bg-amber-400" },
    { key: "active", label: "กำลังผ่อน", dot: "bg-primary" },
    { key: "done", label: "ชำระครบแล้ว", dot: "bg-emerald-500" },
];

export function StatusCard({
    counts,
    thisMonth,
}: {
    counts: DashboardData["statusCounts"];
    thisMonth: DashboardData["thisMonth"];
}) {
    const all = STATUSES.reduce((s, x) => s + counts[x.key], 0);

    return (
        <SectionCard
            title="สถานะสัญญา"
            description={`ทั้งหมด ${all.toLocaleString("th-TH")} สัญญา`}
            href="/manage/debts"
            linkLabel="ดูสัญญา"
        >
            <div className="grid flex-1 content-start gap-5 px-5 pb-5">
                <div
                    aria-hidden
                    className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted"
                >
                    {STATUSES.map(
                        (s) =>
                            counts[s.key] > 0 && (
                                <div
                                    key={s.key}
                                    className={cn("min-w-1", s.dot)}
                                    style={{ flexGrow: counts[s.key] }}
                                />
                            ),
                    )}
                </div>

                <dl className="grid gap-2.5">
                    {STATUSES.map((s) => (
                        <div
                            key={s.key}
                            className="flex items-center gap-2.5 text-sm"
                        >
                            <span
                                aria-hidden
                                className={cn("size-2.5 rounded-full", s.dot)}
                            />
                            <dt className="flex-1 text-muted-foreground">
                                {s.label}
                            </dt>
                            <dd className="font-semibold tabular-nums">
                                {counts[s.key].toLocaleString("th-TH")}
                            </dd>
                            <dd className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                                {percent(counts[s.key], all)}%
                            </dd>
                        </div>
                    ))}
                </dl>

                <Separator />

                <div className="grid gap-3">
                    <div className="grid gap-0.5">
                        <p className="text-sm font-medium">
                            เก็บได้ตามกำหนดเดือนนี้
                        </p>
                        <p className="text-xs text-muted-foreground">
                            จากงวดที่ครบกำหนดในเดือนนี้
                        </p>
                    </div>
                    {thisMonth.due > 0 ? (
                        <InstallmentProgress
                            value={percent(
                                thisMonth.dueCollected,
                                thisMonth.due,
                            )}
                            label={`${baht(thisMonth.dueCollected)} จาก ${baht(thisMonth.due)}`}
                        />
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            ไม่มีงวดที่ครบกำหนดเดือนนี้
                        </p>
                    )}
                </div>
            </div>
        </SectionCard>
    );
}
