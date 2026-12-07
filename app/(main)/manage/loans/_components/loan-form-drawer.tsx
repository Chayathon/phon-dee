"use client";

import { useEffect, useState, useTransition } from "react";
import { createLoan, updateLoan } from "@/app/actions/loans/loans";
import { parseLoanForm } from "@/app/actions/loans/loan.parsers";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { Label } from "@/components/ui/label";
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerHeader,
    DrawerTitle,
} from "@/components/ui/drawer";
import { toast } from "@/components/ui/toast";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
    FREQUENCIES,
    FREQUENCY_LABELS,
    INTEREST_METHODS,
    INTEREST_METHOD_LABELS,
    LOAN_TYPES,
    LOAN_TYPE_LABELS,
} from "@/lib/constants/loan";
import type {
    Frequency,
    InterestMethod,
    LoanFields,
    LoanItem,
    LoanType,
} from "@/app/actions/loans/loan.types";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from "@/components/ui/input-group";

const INSTALLMENT_PRESETS = [1, 2, 3, 4, 5, 6, 9, 12, 18, 24, 30, 36];

type LoanFormDrawerProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    loan?: LoanItem;
};

export function LoanFormDrawer({
    open,
    onOpenChange,
    loan,
}: LoanFormDrawerProps) {
    return (
        <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
            <DrawerContent>
                <LoanForm
                    key={loan?.id ?? "new"}
                    loan={loan}
                    onDone={() => onOpenChange(false)}
                />
            </DrawerContent>
        </Drawer>
    );
}

function LoanForm({ loan, onDone }: { loan?: LoanItem; onDone: () => void }) {
    const [type, setType] = useState<LoanType>(loan?.type ?? "STANDARD");
    const payLater = type === "PAY_LATER";
    const [frequency, setFrequency] = useState<Frequency>(
        loan?.frequency ?? "MONTHLY",
    );
    const [interestMethod, setInterestMethod] = useState<InterestMethod>(
        loan?.interestMethod ?? "EFFECTIVE",
    );
    const [installments, setInstallments] = useState<number[]>(
        loan?.installments ?? [],
    );
    const [preview, setPreview] = useState<string | null>(
        loan?.imageUrl ?? null,
    );
    const [errors, setErrors] = useState<
        Partial<Record<keyof LoanFields, string[]>>
    >({});
    const [pending, startTransition] = useTransition();

    // Free the blob URL of a picked file when it's replaced or the form unmounts.
    useEffect(() => {
        if (!preview?.startsWith("blob:")) return;
        return () => URL.revokeObjectURL(preview);
    }, [preview]);

    const installmentOptions = [
        ...new Set([...INSTALLMENT_PRESETS, ...(loan?.installments ?? [])]),
    ].sort((a, b) => a - b);

    function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        formData.set("type", type);
        formData.set("frequency", frequency);
        formData.set("interestMethod", interestMethod);
        installments.forEach((n) => formData.append("installments", String(n)));
        const parsed = parseLoanForm(formData);

        if (!parsed.ok) {
            setErrors(parsed.fieldErrors);
            return;
        }
        setErrors({});

        startTransition(async () => {
            const res = loan
                ? await updateLoan(loan.id, formData)
                : await createLoan(formData);
            if (res.ok) {
                toast.add({
                    title: loan ? "แก้ไขสินเชื่อสำเร็จ" : "สร้างสินเชื่อใหม่สำเร็จ",
                    description: String(formData.get("name")),
                    type: "success",
                });
                onDone();
            } else
                toast.add({
                    title: "ไม่สามารถบันทึกข้อมูลสินเชื่อได้",
                    description: res.error,
                    type: "error",
                });
        });
    }

    return (
        <>
            <DrawerHeader>
                <DrawerTitle>{loan ? "แก้ไขสินเชื่อ" : "เพิ่มสินเชื่อใหม่"}</DrawerTitle>
                <DrawerDescription>
                    {loan
                        ? "แก้ไขข้อมูลสินเชื่อ"
                        : "สร้างสินเชื่อใหม่เพื่อให้ผู้ใช้งานสามารถเลือกกู้ได้"}
                </DrawerDescription>
            </DrawerHeader>
            <form
                onSubmit={handleSubmit}
                noValidate
                className="flex min-h-0 flex-col gap-5 overflow-y-auto p-4"
            >
                <div className="grid gap-2">
                    <Label id="loan-type-label">ประเภทสินเชื่อ</Label>
                    <ToggleGroup
                        aria-labelledby="loan-type-label"
                        variant="outline"
                        value={[type]}
                        disabled={!!loan}
                        onValueChange={(v) => v[0] && setType(v[0] as LoanType)}
                    >
                        {LOAN_TYPES.map((t) => (
                            <ToggleGroupItem key={t} value={t}>
                                {LOAN_TYPE_LABELS[t]}
                            </ToggleGroupItem>
                        ))}
                    </ToggleGroup>
                    {loan && (
                        <p className="text-xs text-muted-foreground">
                            เปลี่ยนประเภทสินเชื่อหลังสร้างแล้วไม่ได้
                        </p>
                    )}
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="loan-name">ชื่อสินเชื่อ</Label>
                    <Input
                        id="loan-name"
                        name="name"
                        placeholder="สินเชื่อเงินด่วน"
                        defaultValue={loan?.name}
                        aria-invalid={!!errors.name}
                    />
                    <FieldError errors={errors.name} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="loan-image">รูปภาพ</Label>
                    {preview && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={preview}
                            alt="ตัวอย่างรูปสินเชื่อ"
                            className="mx-auto lg:ml-2 my-2 aspect-square size-52 rounded-2xl object-cover drop-shadow-xl"
                        />
                    )}
                    <Input
                        id="loan-image"
                        name="image"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) setPreview(URL.createObjectURL(file));
                        }}
                    />
                </div>

                <fieldset className="grid gap-2">
                    <legend className="mb-2 text-sm leading-none font-medium">
                        วงเงินที่กู้ได้
                    </legend>
                    <div
                        className={
                            payLater
                                ? "grid items-start gap-3"
                                : "grid grid-cols-2 items-start gap-3"
                        }
                    >
                        {!payLater && (
                            <div className="grid gap-2">
                                <Label
                                    htmlFor="loan-min"
                                    className="text-muted-foreground"
                                >
                                    ขั้นต่ำ
                                </Label>
                                <InputGroup>
                                    <InputGroupInput
                                        id="loan-min"
                                        name="minAmount"
                                        placeholder="1000"
                                        type="number"
                                        inputMode="decimal"
                                        min={1}
                                        step="any"
                                        defaultValue={loan?.minAmount}
                                        aria-invalid={!!errors.minAmount}
                                    />
                                    <InputGroupAddon>฿</InputGroupAddon>
                                </InputGroup>
                                <FieldError errors={errors.minAmount} />
                            </div>
                        )}
                        <div className="grid gap-2">
                            <Label
                                htmlFor="loan-max"
                                className="text-muted-foreground"
                            >
                                {payLater ? "วงเงินสูงสุดต่อรายการ" : "สูงสุด"}
                            </Label>
                            <InputGroup>
                                <InputGroupInput
                                    id="loan-max"
                                    name="maxAmount"
                                    placeholder="40000"
                                    type="number"
                                    inputMode="decimal"
                                    min={1}
                                    step="any"
                                    defaultValue={loan?.maxAmount}
                                    aria-invalid={!!errors.maxAmount}
                                />
                                <InputGroupAddon>฿</InputGroupAddon>
                            </InputGroup>
                            <FieldError errors={errors.maxAmount} />
                        </div>
                    </div>
                </fieldset>

                <div className="grid gap-2">
                    <Label id="loan-frequency-label">รอบชำระ</Label>
                    <ToggleGroup
                        aria-labelledby="loan-frequency-label"
                        variant="outline"
                        value={[frequency]}
                        onValueChange={(v) =>
                            v[0] && setFrequency(v[0] as Frequency)
                        }
                    >
                        {FREQUENCIES.map((f) => (
                            <ToggleGroupItem key={f} value={f}>
                                {FREQUENCY_LABELS[f]}
                            </ToggleGroupItem>
                        ))}
                    </ToggleGroup>
                    <FieldError errors={errors.frequency} />
                </div>

                {!payLater && (
                    <div className="grid gap-2">
                        <Label id="loan-interest-method-label">
                            วิธีคิดดอกเบี้ย
                        </Label>
                        <ToggleGroup
                            aria-labelledby="loan-interest-method-label"
                            variant="outline"
                            value={[interestMethod]}
                            onValueChange={(v) =>
                                v[0] &&
                                setInterestMethod(v[0] as InterestMethod)
                            }
                        >
                            {INTEREST_METHODS.map((m) => (
                                <ToggleGroupItem key={m} value={m}>
                                    {INTEREST_METHOD_LABELS[m]}
                                </ToggleGroupItem>
                            ))}
                        </ToggleGroup>
                        <FieldError errors={errors.interestMethod} />
                    </div>
                )}

                {!payLater && (
                    <div className="grid gap-2">
                        <Label htmlFor="loan-rate">อัตราดอกเบี้ย (ต่อปี)</Label>
                        <InputGroup>
                            <InputGroupInput
                                id="loan-rate"
                                name="interestRate"
                                placeholder="15"
                                type="number"
                                inputMode="decimal"
                                min={0}
                                max={100}
                                step="any"
                                defaultValue={loan?.interestRate ?? 0}
                                aria-invalid={!!errors.interestRate}
                            />
                            <InputGroupAddon>%</InputGroupAddon>
                        </InputGroup>
                        <FieldError errors={errors.interestRate} />
                    </div>
                )}

                <div className="grid gap-2">
                    <Label id="loan-installments-label">จำนวนงวดที่ให้บริการ</Label>
                    <ToggleGroup
                        aria-labelledby="loan-installments-label"
                        multiple
                        variant="outline"
                        className="w-full flex-wrap"
                        value={installments.map(String)}
                        onValueChange={(v) =>
                            setInstallments(v.map(Number).sort((a, b) => a - b))
                        }
                    >
                        {installmentOptions.map((n) => (
                            <ToggleGroupItem
                                key={n}
                                value={String(n)}
                                aria-label={`${n} งวด`}
                            >
                                {n}
                            </ToggleGroupItem>
                        ))}
                    </ToggleGroup>
                    <FieldError errors={errors.installments} />
                </div>

                <Button type="submit" size="lg" disabled={pending}>
                    {pending && <Spinner data-icon="inline-start" />}
                    {pending ? "กำลังบันทึก…" : "บันทึก"}
                </Button>
            </form>
        </>
    );
}
