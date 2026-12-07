"use client";

import { useState, useTransition } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { createDebtor, updateDebtor } from "@/app/actions/debtors/debtor";
import { parseDebtorForm } from "@/app/actions/debtors/debtor.parsers";
import type {
    DebtorFields,
    DebtorItem,
    UserOption,
} from "@/app/actions/debtors/debtor.types";
import type { LoanItem } from "@/app/actions/loans/loan.types";
import { today } from "@/lib/date";
import { baht } from "@/lib/format";
import { calculateInstallment, oddDays, roundMoney } from "@/lib/interest";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { DateField } from "./date-field";
import { SelectedLoan } from "./loan-summary";

export function StandardLoanDetailsStep({
    debtor,
    user,
    loan,
    onBack,
    onDone,
}: {
    debtor?: DebtorItem;
    user: UserOption;
    loan: LoanItem;
    onBack?: () => void;
    onDone: () => void;
}) {
    const [amount, setAmount] = useState(debtor ? String(debtor.amount) : "");
    const [installments, setInstallments] = useState<number | undefined>(
        debtor?.installments,
    );
    const [firstDueDate, setFirstDueDate] = useState(
        debtor?.firstDueDate ?? "",
    );
    const [interestStartDate, setInterestStartDate] = useState(
        debtor?.interestStartDate ?? today(),
    );
    const [roundUp, setRoundUp] = useState(
        debtor ? debtor.payment % 10 === 0 : true,
    );
    const available = loan.availableAmount + (debtor?.amount ?? 0);
    const maxAmount = Math.min(loan.maxAmount, available);

    const principal = Number(amount);
    const extraDays =
        firstDueDate && interestStartDate < firstDueDate
            ? oddDays(interestStartDate, firstDueDate, loan.frequency)
            : 0;
    const preview =
        principal > 0 && installments
            ? calculateInstallment({
                  principal,
                  annualRate: loan.interestRate,
                  installments,
                  frequency: loan.frequency,
                  method: loan.interestMethod,
                  roundUp,
                  extraDays,
              })
            : null;
    const firstDiff = preview
        ? roundMoney(preview.firstPayment - preview.payment)
        : 0;

    const [errors, setErrors] = useState<
        Partial<Record<keyof DebtorFields, string[]>>
    >({});
    const [pending, startTransition] = useTransition();

    function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const formData = new FormData();
        formData.set("userId", user.id);
        formData.set("loanId", loan.id);
        formData.set("amount", amount);
        formData.set("installments", String(installments ?? ""));
        formData.set("firstDueDate", firstDueDate);
        formData.set("interestStartDate", interestStartDate);
        formData.set("roundUp", String(roundUp));

        const parsed = parseDebtorForm(formData, { ...loan, maxAmount });
        if (!parsed.ok) {
            setErrors(parsed.fieldErrors);
            return;
        }
        setErrors({});

        startTransition(async () => {
            const res = debtor
                ? await updateDebtor(debtor.id, formData)
                : await createDebtor(formData);
            if (res.ok) {
                toast.add({
                    title: debtor ? "แก้ไขลูกหนี้สำเร็จ" : "เพิ่มลูกหนี้สำเร็จ",
                    description: user.name ?? loan.name,
                    type: "success",
                });
                onDone();
            } else
                toast.add({
                    title: "ไม่สามารถบันทึกข้อมูลลูกหนี้ได้",
                    description: res.error,
                    type: "error",
                });
        });
    }

    return (
        <form
            onSubmit={handleSubmit}
            noValidate
            className="flex min-h-0 flex-col gap-5 overflow-y-auto p-4"
        >
            {onBack && (
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="self-start"
                    onClick={onBack}
                >
                    <ArrowLeft /> ย้อนกลับ
                </Button>
            )}

            <SelectedLoan loan={loan} available={available} />

            <div className="grid gap-2">
                <Label htmlFor="debtor-amount">
                    จำนวนเงินที่กู้ ({baht(loan.minAmount)} – {baht(maxAmount)})
                </Label>
                <InputGroup>
                    <InputGroupInput
                        id="debtor-amount"
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min={loan.minAmount}
                        max={maxAmount}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        aria-invalid={!!errors.amount}
                    />
                    <InputGroupAddon>฿</InputGroupAddon>
                </InputGroup>
                <FieldError errors={errors.amount} />
                {available < loan.maxAmount && (
                    <p className="text-xs text-muted-foreground">
                        สินเชื่อนี้เบิกได้คงเหลือ {baht(available)}
                    </p>
                )}
            </div>

            <div className="grid gap-2">
                <Label id="debtor-installments-label">จำนวนงวด</Label>
                <ToggleGroup
                    aria-labelledby="debtor-installments-label"
                    variant="outline"
                    className="w-full flex-wrap"
                    value={installments ? [String(installments)] : []}
                    onValueChange={(v) =>
                        setInstallments(v[0] ? Number(v[0]) : undefined)
                    }
                >
                    {loan.installments.map((n) => (
                        <ToggleGroupItem key={n} value={String(n)}>
                            {n}
                        </ToggleGroupItem>
                    ))}
                </ToggleGroup>
                <FieldError errors={errors.installments} />
            </div>

            <DateField
                id="debtor-interest-start"
                label="วันที่เริ่มคิดดอกเบี้ย"
                value={interestStartDate}
                onChange={setInterestStartDate}
                errors={errors.interestStartDate}
            />

            <DateField
                id="debtor-first-due"
                label="วันที่ชำระงวดแรก"
                value={firstDueDate}
                onChange={setFirstDueDate}
                errors={errors.firstDueDate}
            />

            <div className="flex items-center justify-between rounded-2xl border p-3">
                <div className="grid gap-0.5">
                    <Label htmlFor="debtor-round">ปัดเศษขึ้นเป็น 10 บาท</Label>
                    <span className="text-xs text-muted-foreground">
                        ปัดยอดชำระแต่ละงวดขึ้นเป็นหลัก 10 บาท
                    </span>
                </div>
                <Switch
                    id="debtor-round"
                    checked={roundUp}
                    onCheckedChange={setRoundUp}
                />
            </div>

            {preview && (
                <div className="grid gap-1 rounded-2xl bg-muted p-3 text-sm">
                    <div className="flex justify-between">
                        <span>ชำระต่องวด</span>
                        <strong>{baht(preview.payment)}</strong>
                    </div>
                    {preview.payment !== preview.rawPayment && (
                        <div className="flex justify-between text-xs text-muted-foreground">
                            <span>ก่อนปัดเศษ</span>
                            <span>{baht(preview.rawPayment)}</span>
                        </div>
                    )}
                    {firstDiff !== 0 && (
                        <>
                            <div className="flex justify-between">
                                <span>ชำระงวดแรก</span>
                                <strong>{baht(preview.firstPayment)}</strong>
                            </div>
                            <div className="flex justify-between text-xs text-muted-foreground">
                                <span>
                                    {firstDiff > 0
                                        ? "ดอกเบี้ยเพิ่ม"
                                        : "ดอกเบี้ยลด"}{" "}
                                    ({Math.abs(extraDays)} วัน)
                                </span>
                                <span>
                                    {firstDiff > 0 ? "+" : "−"}
                                    {baht(Math.abs(firstDiff))}
                                </span>
                            </div>
                        </>
                    )}
                    <div className="flex justify-between text-muted-foreground">
                        <span>ดอกเบี้ยรวม</span>
                        <span>{baht(preview.totalInterest)}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                        <span>ยอดชำระรวม</span>
                        <span>{baht(preview.totalPayment)}</span>
                    </div>
                </div>
            )}

            <Button type="submit" size="lg" disabled={pending}>
                {pending ? (
                    <Spinner data-icon="inline-start" />
                ) : (
                    <Check data-icon="inline-start" />
                )}
                {pending ? "กำลังบันทึก…" : "บันทึก"}
            </Button>
        </form>
    );
}
