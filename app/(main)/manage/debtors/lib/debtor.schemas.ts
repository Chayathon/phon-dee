import { z } from "zod";

import type { LoanItem } from "@/app/actions/loans/loan.types";
import { baht } from "@/lib/format";

export type DebtorLoanTerms = Pick<
    LoanItem,
    "minAmount" | "maxAmount" | "installments"
>;

export function debtorSchema(loan: DebtorLoanTerms) {
    return z.object({
        amount: z.coerce
            .number("กรุณากรอกจำนวนเงิน")
            .min(
                loan.minAmount,
                `จำนวนเงินต้องไม่ต่ำกว่า ${baht(loan.minAmount)}`,
            )
            .max(
                loan.maxAmount,
                `จำนวนเงินต้องไม่เกิน ${baht(loan.maxAmount)}`,
            ),
        installments: z.coerce
            .number("กรุณาเลือกจำนวนงวด")
            .int()
            .refine((n) => loan.installments.includes(n), "จำนวนงวดไม่ถูกต้อง"),
        firstDueDate: z.iso.date("กรุณาเลือกวันที่ชำระงวดแรก"),
        interestStartDate: z.iso.date("กรุณาเลือกวันที่เริ่มคิดดอกเบี้ย"),
        roundUp: z
            .string()
            .nullish()
            .transform((v) => v === "true"),
    }).refine((v) => v.interestStartDate < v.firstDueDate, {
        message: "วันที่เริ่มคิดดอกเบี้ยต้องอยู่ก่อนวันที่ชำระงวดแรก",
        path: ["interestStartDate"],
    });
}
