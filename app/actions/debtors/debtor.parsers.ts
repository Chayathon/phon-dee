import { z } from "zod";

import {
    debtorSchema,
    payLaterSchema,
    type DebtorLoanTerms,
} from "@/app/(main)/manage/debtors/lib/debtor.schemas";
import type {
    ParseResult,
    PayLaterParseResult,
} from "@/app/actions/debtors/debtor.types";

export function parseDebtorForm(
    formData: FormData,
    loan: DebtorLoanTerms,
): ParseResult {
    const result = debtorSchema(loan).safeParse({
        amount: formData.get("amount"),
        installments: formData.get("installments"),
        firstDueDate: formData.get("firstDueDate"),
        interestStartDate: formData.get("interestStartDate"),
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
    loan: DebtorLoanTerms,
): PayLaterParseResult {
    const result = payLaterSchema(loan).safeParse({
        productName: formData.get("productName"),
        amount: formData.get("amount"),
        productUrl: formData.get("productUrl"),
        image: formData.get("image"),
        installments: formData.get("installments"),
        installmentAmount: formData.get("installmentAmount"),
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
