import type { LoanItem } from "@/app/actions/loans/loan.types";
import { LoanAvatar } from "@/components/loan-avatar";
import { FREQUENCY_LABELS } from "@/lib/constants/loan";
import { baht } from "@/lib/format";
import { cn } from "@/lib/utils";

const INTEREST_METHOD_SHORT: Record<LoanItem["interestMethod"], string> = {
    EFFECTIVE: "ลดต้นลดดอก",
    FLAT: "คงที่",
};

export function LoanSummary({
    loan,
    available = loan.availableAmount,
    exhausted = false,
}: {
    loan: LoanItem;
    available?: number;
    exhausted?: boolean;
}) {
    const payLater = loan.type === "PAY_LATER";
    const terms = payLater
        ? `ไม่เกิน ${baht(loan.maxAmount)} ต่อรายการ`
        : `${loan.interestRate}% ต่อปี · ${INTEREST_METHOD_SHORT[loan.interestMethod]}`;
    const limits = [
        !payLater && `${baht(loan.minAmount)} – ${baht(loan.maxAmount)}`,
        FREQUENCY_LABELS[loan.frequency],
        `${loan.installments.join(", ")} งวด`,
    ]
        .filter(Boolean)
        .join(" · ");

    return (
        <>
            <LoanAvatar
                name={loan.name}
                imageUrl={loan.imageUrl}
                className={cn("size-11", exhausted && "grayscale")}
            />
            <span
                className={cn(
                    "grid min-w-0 flex-1 gap-0.5",
                    exhausted && "opacity-60",
                )}
            >
                <span className="truncate font-medium">{loan.name}</span>
                <span className="text-sm">{terms}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                    {limits}
                </span>
            </span>
            <span className="grid shrink-0 justify-items-end gap-0.5">
                <span className="text-xs text-muted-foreground">เบิกได้</span>
                {exhausted ? (
                    <span className="text-sm font-medium text-destructive">
                        วงเงินไม่พอ
                    </span>
                ) : (
                    <span className="font-semibold tabular-nums">
                        {baht(available)}
                    </span>
                )}
            </span>
        </>
    );
}

export function SelectedLoan({
    loan,
    available,
}: {
    loan: LoanItem;
    available: number;
}) {
    return (
        <div className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3">
            <LoanSummary loan={loan} available={available} />
        </div>
    );
}
