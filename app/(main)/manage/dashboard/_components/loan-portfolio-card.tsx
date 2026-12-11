import { Landmark } from "lucide-react";
import type { LoanPortfolio } from "@/app/actions/dashboard/dashboard.types";
import { LoanAvatar } from "@/components/loan-avatar";
import { Badge } from "@/components/ui/badge";
import { baht, percent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SectionCard, SectionEmpty } from "./section-card";

export function LoanPortfolioCard({ loans }: { loans: LoanPortfolio[] }) {
    return (
        <SectionCard
            title="พอร์ตตามสินเชื่อ"
            description="เงินต้นที่ปล่อยอยู่เทียบกับวงเงินคงเหลือ"
            href="/manage/loans"
            linkLabel="จัดการสินเชื่อ"
        >
            {loans.length === 0 ? (
                <SectionEmpty
                    icon={
                        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                            <Landmark className="size-6" />
                        </span>
                    }
                    title="ยังไม่มีสินเชื่อ"
                >
                    เพิ่มสินเชื่อในหน้าสินเชื่อเพื่อเริ่มปล่อยกู้
                </SectionEmpty>
            ) : (
                <ul className="grid gap-3 px-5 pb-5 md:grid-cols-2 2xl:grid-cols-3">
                    {loans.map((loan) => (
                        <LoanRow key={loan.id} loan={loan} />
                    ))}
                </ul>
            )}
        </SectionCard>
    );
}

function LoanRow({ loan }: { loan: LoanPortfolio }) {
    const capital = loan.outstandingPrincipal + loan.availableAmount;
    const used = percent(loan.outstandingPrincipal, capital);

    return (
        <li className="grid content-start gap-3 rounded-2xl border p-4">
            <div className="flex items-center gap-3">
                <LoanAvatar
                    name={loan.name}
                    imageUrl={loan.imageUrl}
                    className={cn("size-10", !loan.active && "grayscale")}
                />
                <div className="grid min-w-0 flex-1 gap-0.5">
                    <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-medium">
                            {loan.name}
                        </span>
                        {!loan.active && (
                            <Badge variant="secondary">ปิดใช้งาน</Badge>
                        )}
                    </div>
                    <span className="truncate text-xs text-muted-foreground">
                        {loan.activeDebts > 0
                            ? `กำลังผ่อน ${loan.activeDebts} สัญญา`
                            : "ยังไม่มีผู้กู้"}
                        {loan.overdueAmount > 0 && (
                            <span className="font-medium text-destructive">
                                {" "}
                                · ค้าง {baht(loan.overdueAmount)}
                            </span>
                        )}
                    </span>
                </div>
                <div className="grid shrink-0 justify-items-end gap-0.5">
                    <span className="text-xs text-muted-foreground">
                        ปล่อยกู้อยู่
                    </span>
                    <span className="font-semibold tabular-nums">
                        {baht(loan.outstandingPrincipal)}
                    </span>
                </div>
            </div>

            <div className="grid gap-1.5">
                <div
                    aria-hidden
                    className="flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-muted"
                >
                    {loan.outstandingPrincipal > 0 && (
                        <div
                            className="rounded-full bg-primary"
                            style={{ width: `${Math.max(used, 1)}%` }}
                        />
                    )}
                </div>
                <p className="flex justify-between gap-3 text-xs text-muted-foreground tabular-nums">
                    <span>ใช้วงเงิน {used}%</span>
                    <span>คงเหลือ {baht(loan.availableAmount)}</span>
                </p>
            </div>
        </li>
    );
}
