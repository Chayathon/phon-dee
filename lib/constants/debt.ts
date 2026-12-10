/** Mirrors the Prisma `DebtStatus` enum; `PAID` is set when the last installment is paid. */
export const DEBT_STATUSES = ["ACTIVE", "PAID"] as const;
export type DebtStatus = (typeof DEBT_STATUSES)[number];
