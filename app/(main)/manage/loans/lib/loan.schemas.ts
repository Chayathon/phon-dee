import { z } from "zod";

import {
    FREQUENCIES,
    INTEREST_METHODS,
    type LoanType,
} from "@/lib/constants/loan";

const common = {
    name: z.string().trim().min(1, "กรุณากรอกชื่อสินเชื่อ"),
    maxAmount: z.coerce
        .number("กรุณากรอกจำนวนเงินสูงสุด")
        .min(1, "จำนวนเงินสูงสุดต้องมากกว่า 0"),
    frequency: z.enum(FREQUENCIES, "รอบชำระไม่ถูกต้อง"),
    installments: z
        .array(z.coerce.number().int().positive())
        .min(1, "กรุณาเลือกจำนวนงวดอย่างน้อยหนึ่งตัวเลือก")
        .transform((a) => [...new Set(a)].sort((x, y) => x - y)),
    image: z
        .instanceof(File)
        .nullable()
        .transform((f) => (f && f.size > 0 ? f : null)),
};

const standardLoanSchema = z
    .object({
        ...common,
        minAmount: z.coerce
            .number("กรุณากรอกจำนวนเงินขั้นต่ำ")
            .min(1, "จำนวนเงินขั้นต่ำต้องมากกว่า 0"),
        interestMethod: z.enum(INTEREST_METHODS, "วิธีคิดดอกเบี้ยไม่ถูกต้อง"),
        interestRate: z.coerce
            .number("กรุณากรอกอัตราดอกเบี้ย")
            .min(0, "อัตราดอกเบี้ยต้องไม่ติดลบ")
            .max(100, "อัตราดอกเบี้ยต้องไม่เกิน 100%"),
    })
    .refine((v) => v.maxAmount > v.minAmount, {
        message: "จำนวนเงินสูงสุดต้องมากกว่าจำนวนเงินขั้นต่ำ",
        path: ["maxAmount"],
    })
    .transform((v) => ({ ...v, type: "STANDARD" as LoanType }));

const payLaterLoanSchema = z.object(common).transform((v) => ({
    ...v,
    type: "PAY_LATER" as LoanType,
    minAmount: 0,
    interestMethod: "EFFECTIVE" as const,
    interestRate: 0,
}));

export const loanSchemaFor = (type: LoanType) =>
    type === "PAY_LATER" ? payLaterLoanSchema : standardLoanSchema;

export type LoanFields = z.output<typeof standardLoanSchema>;
