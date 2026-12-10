import { z } from "zod";

import type { LoanItem } from "@/app/actions/loans/loan.types";
import { baht } from "@/lib/format";

export type DebtorLoanTerms = Pick<
    LoanItem,
    "minAmount" | "maxAmount" | "installments"
>;

export function debtorSchema(loan: DebtorLoanTerms) {
    return z
        .object({
            amount: z.coerce
                .number("กรุณากรอกจำนวนเงิน")
                .multipleOf(0.01, "จำนวนเงินต้องมีทศนิยมไม่เกิน 2 ตำแหน่ง")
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
                .refine(
                    (n) => loan.installments.includes(n),
                    "จำนวนงวดไม่ถูกต้อง",
                ),
            firstDueDate: z.iso.date("กรุณาเลือกวันที่ชำระงวดแรก"),
            interestStartDate: z.iso.date("กรุณาเลือกวันที่เบิกสินเชื่อ"),
            roundUp: z
                .string()
                .nullish()
                .transform((v) => v === "true"),
        })
        .refine((v) => v.interestStartDate < v.firstDueDate, {
            message: "วันที่เบิกสินเชื่อต้องอยู่ก่อนวันที่ชำระงวดแรก",
            path: ["interestStartDate"],
        });
}

export function payLaterSchema(
    loan: Pick<LoanItem, "maxAmount" | "installments">,
) {
    return (
        z
            .object({
                productName: z
                    .string("กรุณากรอกชื่อสินค้า")
                    .trim()
                    .min(1, "กรุณากรอกชื่อสินค้า"),
                amount: z.coerce
                    .number("กรุณากรอกราคาสินค้า")
                    .positive("ราคาสินค้าต้องมากกว่า 0")
                    .multipleOf(0.01, "ราคาสินค้าต้องมีทศนิยมไม่เกิน 2 ตำแหน่ง")
                    .max(
                        loan.maxAmount,
                        `ราคาสินค้าต้องไม่เกิน ${baht(loan.maxAmount)}`,
                    ),
                productUrl: z
                    .string()
                    .nullish()
                    .transform((v) => v?.trim() || null)
                    .pipe(z.httpUrl("ลิงก์สินค้าไม่ถูกต้อง").nullable()),
                image: z
                    .instanceof(File)
                    .nullish()
                    .transform((f) => (f && f.size > 0 ? f : null)),
                installments: z.coerce
                    .number("กรุณาเลือกจำนวนงวด")
                    .int()
                    .refine(
                        (n) => loan.installments.includes(n),
                        "จำนวนงวดไม่ถูกต้อง",
                    ),
                roundUp: z
                    .string()
                    .nullish()
                    .transform((v) => v === "true"),
                purchaseDate: z.iso.date("กรุณาเลือกวันที่ซื้อสินค้า"),
                firstDueDate: z.iso.date("กรุณาเลือกวันที่ชำระงวดแรก"),
            })
            // The purchase date is the interest start date, so it must come first.
            .refine((v) => v.purchaseDate < v.firstDueDate, {
                message: "วันที่ชำระงวดแรกต้องอยู่หลังวันที่ซื้อสินค้า",
                path: ["firstDueDate"],
            })
    );
}
