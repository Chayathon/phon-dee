"use client";

import { useState, useTransition } from "react";
import { CircleAlert, HandCoins, Info, PiggyBank, Receipt } from "lucide-react";
import { payInstallments } from "@/app/actions/debts/debt";
import type { DebtInstallment } from "@/app/actions/debts/debt.types";
import { sumAmount } from "@/app/actions/debts/debt.due";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { baht } from "@/lib/format";
import { cn } from "@/lib/utils";

export function DebtPayAllDialog({
    name,
    installments,
    onClose,
}: {
    name: string | null;
    installments: DebtInstallment[] | null;
    onClose: () => void;
}) {
    const [pending, startTransition] = useTransition();
    const [shown, setShown] = useState(installments);
    if (installments && installments !== shown) setShown(installments);

    const rows = shown ?? [];
    const total = sumAmount(rows);
    const principal = sumAmount(rows.map((r) => ({ amount: r.principal })));
    const overdue = rows.filter((r) => r.overdue).length;

    function confirmPay() {
        if (!installments) return;
        const count = installments.length;
        startTransition(async () => {
            const res = await payInstallments(installments.map((r) => r.id));
            if (res.ok) {
                toast.add({
                    title: "บันทึกการชำระสำเร็จ",
                    description: `${count} งวด · คืนวงเงิน ${baht(principal)}`,
                    type: "success",
                });
            } else {
                toast.add({
                    title: "ไม่สามารถบันทึกการชำระได้",
                    description: res.error,
                    type: "error",
                });
            }
            onClose();
        });
    }

    return (
        <AlertDialog
            open={installments !== null}
            onOpenChange={(o) => !o && !pending && onClose()}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        ยืนยันรับชำระทั้งหมด {rows.length} งวด?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        {name ?? "ลูกหนี้"}
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <div className="grid gap-3 rounded-2xl border p-4">
                    <div className="grid gap-0.5">
                        <span className="text-xs text-muted-foreground">
                            ยอดชำระรวม
                        </span>
                        <span className="text-2xl font-bold tabular-nums">
                            {baht(total)}
                        </span>
                    </div>
                    <Separator />
                    <dl className="grid grid-cols-2 gap-3">
                        <div className="grid gap-0.5">
                            <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Receipt className="size-3.5 shrink-0" />
                                จำนวนงวด
                            </dt>
                            <dd className="text-sm font-semibold tabular-nums">
                                {rows.length} งวด
                            </dd>
                        </div>
                        <div className="grid gap-0.5">
                            <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                                <PiggyBank className="size-3.5 shrink-0" />
                                คืนวงเงิน
                            </dt>
                            <dd className="text-sm font-semibold tabular-nums">
                                {baht(principal)}
                            </dd>
                        </div>
                    </dl>
                </div>

                <Alert
                    variant={overdue > 0 ? "danger" : "default"}
                    className={cn(
                        "rounded-xl px-3.5 py-3",
                        overdue === 0 && "bg-muted/50",
                    )}
                >
                    {overdue > 0 ? <CircleAlert /> : <Info />}
                    <AlertTitle>บันทึกแล้วจะยกเลิกภายหลังไม่ได้</AlertTitle>
                    {overdue > 0 && (
                        <AlertDescription>
                            มี {overdue} งวดที่เลยกำหนดแล้ว
                        </AlertDescription>
                    )}
                </Alert>

                <AlertDialogFooter>
                    <AlertDialogCancel disabled={pending}>
                        ยกเลิก
                    </AlertDialogCancel>
                    <AlertDialogAction disabled={pending} onClick={confirmPay}>
                        {pending ? (
                            <Spinner data-icon="inline-start" />
                        ) : (
                            <HandCoins data-icon="inline-start" />
                        )}
                        รับชำระทั้งหมด
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
