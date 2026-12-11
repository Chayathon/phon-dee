import { z } from "zod";

import {
    debtSchema,
    payLaterSchema,
    type DebtLoanTerms,
} from "@/app/(main)/manage/debts/lib/debt.schemas";
import type {
    ParseResult,
    PayLaterParseResult,
} from "@/app/actions/debts/debt.types";

export function parseDebtForm(
    formData: FormData,
    loan: DebtLoanTerms,
): ParseResult {
    const result = debtSchema(loan).safeParse({
        amount: formData.get("amount"),
        installments: formData.get("installments"),
        firstDueDate: formData.get("firstDueDate"),
        disbursementDate: formData.get("disbursementDate"),
        roundUp: formData.get("roundUp"),
    });
    return result.success
        ? { ok: true, data: result.data }
        : {
              ok: false,
              error: result.error.issues[0].message,
              fieldErrors: z.flattenError(result.error).fieldErrors,
          };
}

export function parsePayLaterForm(
    formData: FormData,
    loan: DebtLoanTerms,
): PayLaterParseResult {
    const result = payLaterSchema(loan).safeParse({
        productName: formData.get("productName"),
        amount: formData.get("amount"),
        productUrl: formData.get("productUrl"),
        image: formData.get("image"),
        installments: formData.get("installments"),
        roundUp: formData.get("roundUp"),
        purchaseDate: formData.get("purchaseDate"),
        firstDueDate: formData.get("firstDueDate"),
    });
    return result.success
        ? { ok: true, data: result.data }
        : {
              ok: false,
              error: result.error.issues[0].message,
              fieldErrors: z.flattenError(result.error).fieldErrors,
          };
}
