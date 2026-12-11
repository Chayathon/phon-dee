"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import type { DebtItem } from "@/app/actions/debts/debt.types";
import { DebtRemindDialog } from "@/app/(main)/manage/debts/_components/debt-remind-dialog";
import { Button } from "@/components/ui/button";

/** Reminds everyone still owing for `month`, one LINE message per person. */
export function RemindAllButton({
    debts,
    month,
}: {
    /** Active debts of everyone who still owes. */
    debts: DebtItem[];
    /** "YYYY-MM" */
    month: string;
}) {
    const [reminding, setReminding] = useState<DebtItem[] | null>(null);

    return (
        <>
            <Button
                size="sm"
                variant="outline"
                aria-label="ส่งข้อความทุกคน"
                className="shrink-0 max-sm:size-7 max-sm:p-0"
                onClick={() => setReminding(debts)}
            >
                <MessageCircle data-icon="inline-start" />
                <span className="max-sm:hidden">ส่งข้อความทุกคน</span>
            </Button>
            <DebtRemindDialog
                debtors={reminding}
                throughMonth={month}
                onClose={() => setReminding(null)}
            />
        </>
    );
}
