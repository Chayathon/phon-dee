"use client";

import { useEffect, useState, useTransition } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { createDebtor, updateDebtor } from "@/app/actions/debtors/debtor";
import { parsePayLaterForm } from "@/app/actions/debtors/debtor.parsers";
import type {
    DebtorItem,
    PayLaterFields,
    UserOption,
} from "@/app/actions/debtors/debtor.types";
import type { LoanItem } from "@/app/actions/loans/loan.types";
import { today } from "@/lib/date";
import { baht } from "@/lib/format";
import {
    calculateInstallment,
    isRoundedPayment,
    oddDays,
    roundMoney,
} from "@/lib/interest";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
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

export function PayLaterDetailsStep({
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
    const product = debtor?.product;
    const [price, setPrice] = useState(debtor ? String(debtor.amount) : "");
    const [installments, setInstallments] = useState<number | undefined>(
        debtor?.installments,
    );
    const [roundUp, setRoundUp] = useState(
        debtor ? isRoundedPayment(debtor.payment) : true,
    );
    const [purchaseDate, setPurchaseDate] = useState(
        product?.purchaseDate || today(),
    );
    const [firstDueDate, setFirstDueDate] = useState(
        debtor?.firstDueDate ?? "",
    );
    const [preview, setPreview] = useState<string | null>(
        product?.imageUrl ?? null,
    );
    const [errors, setErrors] = useState<
        Partial<Record<keyof PayLaterFields, string[]>>
    >({});
    const [pending, startTransition] = useTransition();

    // Free the blob URL of a picked file when it's replaced or the form unmounts.
    useEffect(() => {
        if (!preview?.startsWith("blob:")) return;
        return () => URL.revokeObjectURL(preview);
    }, [preview]);

    const available = loan.availableAmount + (debtor?.amount ?? 0);
    const maxAmount = Math.min(loan.maxAmount, available);

    const priceValue = Number(price);
    // Mirrors buildPayLaterSchedule on the server: interest starts on the
    // purchase date.
    const extraDays =
        firstDueDate && purchaseDate < firstDueDate
            ? oddDays(purchaseDate, firstDueDate, loan.frequency)
            : 0;
    const quote =
        priceValue > 0 && installments
            ? calculateInstallment({
                  principal: priceValue,
                  annualRate: loan.interestRate,
                  installments,
                  frequency: loan.frequency,
                  method: loan.interestMethod,
                  roundUp,
                  extraDays,
              })
            : null;
    const firstDiff = quote
        ? roundMoney(quote.firstPayment - quote.payment)
        : 0;

    function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const formData = new FormData(e.currentTarget);
        formData.set("userId", user.id);
        formData.set("loanId", loan.id);
        formData.set("installments", String(installments ?? ""));
        formData.set("purchaseDate", purchaseDate);
        formData.set("firstDueDate", firstDueDate);
        formData.set("roundUp", String(roundUp));

        const parsed = parsePayLaterForm(formData, { ...loan, maxAmount });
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
                    description: `${user.name ?? ""} · ${parsed.data.productName}`,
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
                <Label htmlFor="product-name">ชื่อสินค้า</Label>
                <Input
                    id="product-name"
                    name="productName"
                    placeholder="iPhone 17 Pro 256GB"
                    defaultValue={product?.name}
                    aria-invalid={!!errors.productName}
                />
                <FieldError errors={errors.productName} />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="product-price">
                    ราคาสินค้า (ไม่เกิน {baht(maxAmount)})
                </Label>
                <InputGroup>
                    <InputGroupInput
                        id="product-price"
                        name="amount"
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min={0}
                        max={maxAmount}
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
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
                <Label htmlFor="product-url">
                    ลิงก์สินค้า{" "}
                    <span className="font-normal text-muted-foreground">
                        (ไม่บังคับ)
                    </span>
                </Label>
                <Input
                    id="product-url"
                    name="productUrl"
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    defaultValue={product?.url ?? undefined}
                    aria-invalid={!!errors.productUrl}
                />
                <FieldError errors={errors.productUrl} />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="product-image">
                    รูปสินค้า{" "}
                    <span className="font-normal text-muted-foreground">
                        (ไม่บังคับ)
                    </span>
                </Label>
                {preview && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={preview}
                        alt="ตัวอย่างรูปสินค้า"
                        className="mx-auto my-2 aspect-square size-40 rounded-2xl object-cover drop-shadow-xl lg:ml-2"
                    />
                )}
                <Input
                    id="product-image"
                    name="image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    aria-invalid={!!errors.image}
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setPreview(URL.createObjectURL(file));
                    }}
                />
                <FieldError errors={errors.image} />
            </div>

            <div className="grid gap-2">
                <Label id="pay-later-installments-label">จำนวนงวด</Label>
                <ToggleGroup
                    aria-labelledby="pay-later-installments-label"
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
                id="pay-later-purchase-date"
                label="วันที่ซื้อสินค้า"
                value={purchaseDate}
                onChange={setPurchaseDate}
                errors={errors.purchaseDate}
            />

            <DateField
                id="pay-later-first-due"
                label="วันที่ชำระงวดแรก"
                value={firstDueDate}
                onChange={setFirstDueDate}
                errors={errors.firstDueDate}
            />

            <div className="flex items-center justify-between rounded-2xl border p-3">
                <div className="grid gap-0.5">
                    <Label htmlFor="pay-later-round">ปัดเศษขึ้นเป็น 10 บาท</Label>
                    <span className="text-xs text-muted-foreground">
                        ปัดยอดชำระแต่ละงวดขึ้นเป็นหลัก 10 บาท
                    </span>
                </div>
                <Switch
                    id="pay-later-round"
                    checked={roundUp}
                    onCheckedChange={setRoundUp}
                />
            </div>

            {quote && (
                <div className="grid gap-1 rounded-2xl bg-muted p-3 text-sm">
                    <div className="flex justify-between">
                        <span>ชำระต่องวด</span>
                        <strong>{baht(quote.payment)}</strong>
                    </div>
                    {quote.payment !== quote.rawPayment && (
                        <div className="flex justify-between text-xs text-muted-foreground">
                            <span>ก่อนปัดเศษ</span>
                            <span>{baht(quote.rawPayment)}</span>
                        </div>
                    )}
                    {firstDiff !== 0 && (
                        <>
                            <div className="flex justify-between">
                                <span>ชำระงวดแรก</span>
                                <strong>{baht(quote.firstPayment)}</strong>
                            </div>
                            <div className="flex justify-between text-xs text-muted-foreground">
                                <span>
                                    {firstDiff > 0
                                        ? "ดอกเบี้ยเพิ่ม"
                                        : "ดอกเบี้ยลด"}{" "}
                                    ({Math.abs(extraDays)} วัน นับจากวันซื้อ)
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
                        <span>{baht(quote.totalInterest)}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                        <span>ยอดชำระรวม</span>
                        <span>{baht(quote.totalPayment)}</span>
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
