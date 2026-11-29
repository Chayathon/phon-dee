import "server-only";
import type { Prisma } from "@/app/generated/prisma/client";
import { ActionError } from "@/lib/action";
import { baht } from "@/lib/format";
import { roundMoney } from "@/lib/interest";

type Tx = Prisma.TransactionClient;

/**
 * Lock a row until the transaction ends, so read-check-write sequences on it
 * can't interleave (Postgres runs at READ COMMITTED by default).
 */
export async function lockRow(
    tx: Tx,
    table: "Loan" | "Debt",
    id: string,
): Promise<void> {
    if (table === "Loan")
        await tx.$queryRaw`SELECT 1 FROM "Loan" WHERE "id" = ${id} FOR UPDATE`;
    else await tx.$queryRaw`SELECT 1 FROM "Debt" WHERE "id" = ${id} FOR UPDATE`;
}

/**
 * Deduct `amount` from the loan's available balance (on a draw).
 * Check + deduct is one UPDATE, so concurrent draws can't overspend.
 * Throws if the balance is too low.
 */
export async function drawFromLoan(
    tx: Tx,
    loanId: string,
    amount: number,
    message?: (available: number) => string,
): Promise<void> {
    const value = roundMoney(amount);
    if (value <= 0) return;

    const { count } = await tx.loan.updateMany({
        where: { id: loanId, availableAmount: { gte: value } },
        data: { availableAmount: { decrement: value } },
    });
    if (count > 0) return;

    const loan = await tx.loan.findUnique({
        where: { id: loanId },
        select: { availableAmount: true },
    });
    if (!loan) throw new ActionError("ไม่พบสินเชื่อ");

    const available = Math.max(0, loan.availableAmount.toNumber());

    throw new ActionError(
        message?.(available) ??
            `ยอดเงินที่เบิกได้ของสินเชื่อไม่เพียงพอ (คงเหลือ ${baht(available)})`,
    );
}

/** Add `amount` back to the loan's available balance (on payment or debt deletion). */
export async function returnToLoan(
    tx: Tx,
    loanId: string,
    amount: number,
): Promise<void> {
    const value = roundMoney(amount);
    if (value <= 0) return;

    await tx.loan.update({
        where: { id: loanId },
        data: { availableAmount: { increment: value } },
    });
}

/** Change the balance by `delta`: negative → draw, positive → return. */
export async function adjustLoanBalance(
    tx: Tx,
    loanId: string,
    delta: number,
    message?: (available: number) => string,
): Promise<void> {
    if (delta < 0) await drawFromLoan(tx, loanId, -delta, message);
    else await returnToLoan(tx, loanId, delta);
}
