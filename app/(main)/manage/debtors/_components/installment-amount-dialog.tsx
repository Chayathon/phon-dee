"use client";

import { useState, useTransition } from "react";
import { Pencil } from "lucide-react";
import { updateInstallmentAmount } from "@/app/actions/debtors/debtor";
import type { DebtorInstallment } from "@/app/actions/debtors/debtor.types";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FieldError } from "@/components/ui/field-error";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { thaiDate } from "@/lib/date";
import { baht } from "@/lib/format";

export function InstallmentAmountDialog({
    installment,
    onClose,
}: {
    installment: DebtorInstallment | null;
    onClose: () => void;
}) {
    const [pending, startTransition] = useTransition();
    const [shown, setShown] = useState(installment);
    const [value, setValue] = useState("");
    const [error, setError] = useState<string | undefined>();
    if (installment && installment !== shown) {
        setShown(installment);
        setValue(String(installment.amount));
        setError(undefined);
    }

    function save() {
        if (!installment) return;
        const target = installment;
        const amount = Number(value);
        if (value.trim() === "" || !(amount > 0)) {
            setError("กรุณากรอกจำนวนเงินมากกว่า 0");
            return;
        }
        if (amount === target.amount) {
            onClose();
            return;
        }
        startTransition(async () => {
            const res = await updateInstallmentAmount(target.id, amount);
            if (res.ok) {
                toast.add({
                    title: "แก้ไขยอดงวดสำเร็จ",
                    description: `งวดที่ ${target.no} · ${baht(target.amount)} → ${baht(amount)}`,
                    type: "success",
                });
                onClose();
            } else {
                setError(res.error);
            }
        });
    }

    return (
        <AlertDialog
            open={installment !== null}
            onOpenChange={(o) => !o && !pending && onClose()}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        แก้ไขยอดงวดที่ {shown?.no}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        {shown &&
                            `ครบกำหนด ${thaiDate(shown.dueDate)} · เงินต้น ${baht(shown.principal)}`}
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <form
                    className="grid gap-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        save();
                    }}
                >
                    <Label htmlFor="installment-amount">ยอดชำระ</Label>
                    <InputGroup>
                        <InputGroupInput
                            id="installment-amount"
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            min={0.01}
                            value={value}
                            onChange={(e) => {
                                setValue(e.target.value);
                                setError(undefined);
                            }}
                            aria-invalid={!!error}
                            disabled={pending}
                            autoFocus
                        />
                        <InputGroupAddon>฿</InputGroupAddon>
                    </InputGroup>
                    <FieldError errors={error ? [error] : undefined} />
                </form>

                <AlertDialogFooter>
                    <AlertDialogCancel disabled={pending}>
                        ยกเลิก
                    </AlertDialogCancel>
                    <AlertDialogAction disabled={pending} onClick={save}>
                        {pending ? (
                            <Spinner data-icon="inline-start" />
                        ) : (
                            <Pencil data-icon="inline-start" />
                        )}
                        บันทึก
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
