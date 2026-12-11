"use client";

import { deleteDebt } from "@/app/actions/debts/debt";
import type { DebtItem } from "@/app/actions/debts/debt.types";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";

export function DebtDeleteDialog({
    debtor,
    onClose,
}: {
    debtor: DebtItem | null;
    onClose: () => void;
}) {
    return (
        <ConfirmDeleteDialog
            target={debtor}
            onClose={onClose}
            onConfirm={(d) => deleteDebt(d.id)}
            title={(d) => (
                <>
                    ยืนยันที่จะลบหนี้ของ <strong>{d.userName}</strong>?
                </>
            )}
            description="ตารางงวดชำระทั้งหมดจะถูกลบด้วย และไม่สามารถกู้คืนได้"
            confirmLabel="ลบหนี้"
            successTitle="ลบรายการหนี้สำเร็จ"
            errorTitle="ไม่สามารถลบรายการหนี้ได้"
            describe={(d) => d.userName ?? d.loanName}
        />
    );
}
