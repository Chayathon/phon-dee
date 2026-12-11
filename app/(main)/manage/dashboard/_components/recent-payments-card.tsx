import { ReceiptText } from "lucide-react";
import type { RecentPayment } from "@/app/actions/dashboard/dashboard.types";
import { UserAvatar } from "@/components/user-avatar";
import { daysUntil, thaiDate } from "@/lib/date";
import { baht } from "@/lib/format";
import { SectionCard, SectionEmpty } from "./section-card";

function paidLabel(iso: string, todayIso: string) {
    const days = daysUntil(iso, todayIso);
    if (days === 0) return "วันนี้";
    if (days === -1) return "เมื่อวาน";
    return thaiDate(iso);
}

export function RecentPaymentsCard({
    payments,
    today,
}: {
    payments: RecentPayment[];
    today: string;
}) {
    return (
        <SectionCard title="รับชำระล่าสุด">
            {payments.length === 0 ? (
                <SectionEmpty
                    icon={
                        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                            <ReceiptText className="size-6" />
                        </span>
                    }
                    title="ยังไม่มีการรับชำระ"
                >
                    งวดที่บันทึกว่าชำระแล้วจะแสดงที่นี่
                </SectionEmpty>
            ) : (
                <ul className="divide-y px-5 pb-2">
                    {payments.map((p) => (
                        <li key={p.id} className="flex items-center gap-3 py-3">
                            <UserAvatar
                                name={p.userName}
                                picture={p.userPicture}
                                className="size-9"
                            />
                            <div className="grid min-w-0 flex-1 gap-0.5">
                                <span className="truncate font-medium">
                                    {p.userName ?? "ไม่ระบุชื่อ"}
                                </span>
                                <span className="truncate text-xs text-muted-foreground tabular-nums">
                                    {p.loanName} · งวด {p.no}/{p.installments}
                                </span>
                            </div>
                            <div className="grid shrink-0 justify-items-end gap-0.5 whitespace-nowrap">
                                <span className="font-semibold tabular-nums">
                                    {baht(p.amount)}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    {paidLabel(p.paidDate, today)}
                                </span>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </SectionCard>
    );
}
