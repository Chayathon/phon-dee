"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { isAdmin } from "@/lib/guard";
import {
    ActionError,
    FORBIDDEN,
    errorMessage,
    fail,
    type ActionResult,
} from "@/lib/action";
import { addPeriods, toDate, toIso, today } from "@/lib/date";
import {
    calculateInstallment,
    isRoundedPayment,
    oddDays,
    principalSchedule,
} from "@/lib/interest";
import {
    adjustLoanBalance,
    drawFromLoan,
    lockRow,
    returnToLoan,
} from "@/lib/loan-balance";
import { pushMessage } from "@/lib/line";
import {
    parseDebtForm,
    parsePayLaterForm,
} from "@/app/actions/debts/debt.parsers";
import {
    summaryMessage,
    type ReminderItem,
} from "@/app/actions/debts/debt.flex";
import {
    MONTH_RE,
    remindInstallments,
    dueStatus,
    sumAmount,
} from "@/app/actions/debts/debt.due";
import type {
    BulkRemindResult,
    DebtFields,
    PayLaterFields,
} from "@/app/actions/debts/debt.types";
import type { DebtLoanTerms } from "@/app/(main)/manage/debts/lib/debt.schemas";
import {
    removeProductImage,
    uploadProductImage,
} from "@/app/(main)/manage/debts/lib/product-image";
import type { Debt, Loan, Prisma } from "@/app/generated/prisma/client";

const PATH = "/manage/debts";

function revalidate() {
    revalidatePath(PATH);
    revalidatePath("/manage/loans");
    revalidatePath("/manage/dashboard");
}

/** The loan limits the debtor form is validated against, as plain numbers. */
function loanTerms(loan: Loan): DebtLoanTerms {
    return {
        minAmount: Number(loan.minAmount),
        maxAmount: Number(loan.maxAmount),
        installments: loan.installments,
    };
}

/**
 * Installment rows for a new debt: the same payment each period (the first
 * also carries interest for the days between the interest start date and the
 * first regular period), principal split evenly (the last row absorbs
 * rounding), and due dates counted from the first, so a short month doesn't
 * shift later dates: Jan 31 → Feb 28 → Mar 31.
 */
function buildSchedule(debtId: string, loan: Loan, fields: DebtFields) {
    const { payment, firstPayment } = calculateInstallment({
        principal: fields.amount,
        annualRate: loan.interestRate,
        installments: fields.installments,
        frequency: loan.frequency,
        method: loan.interestMethod,
        roundUp: fields.roundUp,
        extraDays: oddDays(
            fields.disbursementDate,
            fields.firstDueDate,
            loan.frequency,
        ),
    });
    const principals = principalSchedule(fields.amount, fields.installments);
    return principals.map((principal, i) => ({
        debtId,
        amount: i === 0 ? firstPayment : payment,
        principal,
        dueDate: toDate(addPeriods(fields.firstDueDate, i, loan.frequency)),
    }));
}

/**
 * Pay Later rows: the same as `buildSchedule`, with the product price as
 * principal and the purchase date as the interest start date, so the first
 * installment carries the odd-days interest up to the first regular period.
 */
function buildPayLaterSchedule(
    debtId: string,
    loan: Loan,
    fields: Omit<PayLaterFields, "image">,
) {
    const { payment, firstPayment } = calculateInstallment({
        principal: fields.amount,
        annualRate: loan.interestRate,
        installments: fields.installments,
        frequency: loan.frequency,
        method: loan.interestMethod,
        roundUp: fields.roundUp,
        extraDays: oddDays(
            fields.purchaseDate,
            fields.firstDueDate,
            loan.frequency,
        ),
    });
    const principals = principalSchedule(fields.amount, fields.installments);
    return principals.map((principal, i) => ({
        debtId,
        amount: i === 0 ? firstPayment : payment,
        principal,
        dueDate: toDate(addPeriods(fields.firstDueDate, i, loan.frequency)),
    }));
}

function payLaterDebtData(fields: Omit<PayLaterFields, "image">) {
    return {
        amount: fields.amount,
        installments: fields.installments,
        productName: fields.productName,
        productUrl: fields.productUrl,
        // The purchase date is the interest start date.
        interestStartDate: toDate(fields.purchaseDate),
    };
}

/**
 * Whether the submitted form changes anything `buildPayLaterSchedule` reads.
 * `roundUp` isn't stored, so it is compared against the value the edit form
 * pre-fills (inferred from the last installment): untouched, it matches.
 */
function scheduleTermsChanged(
    debt: Debt,
    rows: { amount: Prisma.Decimal; dueDate: Date }[],
    fields: Omit<PayLaterFields, "image">,
): boolean {
    const first = rows.at(0);
    const last = rows.at(-1);
    if (!first || !last) return true;

    return (
        Number(debt.amount) !== fields.amount ||
        debt.installments !== fields.installments ||
        rows.length !== fields.installments ||
        (debt.interestStartDate ? toIso(debt.interestStartDate) : null) !==
            fields.purchaseDate ||
        toIso(first.dueDate) !== fields.firstDueDate ||
        isRoundedPayment(Number(last.amount)) !== fields.roundUp
    );
}

async function createPayLaterDebt(
    userId: string,
    loan: Loan,
    formData: FormData,
): Promise<ActionResult> {
    const parsed = parsePayLaterForm(formData, loanTerms(loan));
    if (!parsed.ok) return parsed;
    const { image, ...fields } = parsed.data;

    // Upload outside the transaction so it doesn't hold the loan row lock.
    const imageUrl = image ? await uploadProductImage(image) : null;
    try {
        await prisma.$transaction(async (tx) => {
            await drawFromLoan(tx, loan.id, fields.amount);
            const debt = await tx.debt.create({
                data: {
                    userId,
                    loanId: loan.id,
                    ...payLaterDebtData(fields),
                    productImageUrl: imageUrl,
                },
            });
            await tx.installment.createMany({
                data: buildPayLaterSchedule(debt.id, loan, fields),
            });
        });
    } catch (e) {
        await removeProductImage(imageUrl);
        throw e;
    }
    return { ok: true };
}

async function updatePayLaterDebt(
    id: string,
    loan: Loan,
    formData: FormData,
): Promise<ActionResult> {
    const parsed = parsePayLaterForm(formData, loanTerms(loan));
    if (!parsed.ok) return parsed;
    const { image, ...fields } = parsed.data;

    const uploaded = image ? await uploadProductImage(image) : null;
    let previousImage: string | null;
    try {
        previousImage = await prisma.$transaction(async (tx) => {
            await lockRow(tx, "Debt", id);
            const debt = await tx.debt.findUnique({ where: { id } });
            if (!debt) throw new ActionError("ไม่พบรายการหนี้");

            const paidCount = await tx.installment.count({
                where: { debtId: id, paid: true },
            });
            if (paidCount > 0)
                throw new ActionError("ไม่สามารถแก้ไขได้ เนื่องจากมีการชำระงวดแล้ว");

            await tx.debt.update({
                where: { id },
                data: {
                    ...payLaterDebtData(fields),
                    productImageUrl: uploaded ?? debt.productImageUrl,
                },
            });

            // Product name, link or image alone leave the schedule as is, so
            // installment amounts edited by hand survive.
            const rows = await tx.installment.findMany({
                where: { debtId: id },
                orderBy: { dueDate: "asc" },
                select: { amount: true, dueDate: true },
            });
            if (!scheduleTermsChanged(debt, rows, fields))
                return debt.productImageUrl;

            await adjustLoanBalance(
                tx,
                debt.loanId,
                Number(debt.amount) - fields.amount,
            );
            await tx.installment.deleteMany({ where: { debtId: id } });
            await tx.installment.createMany({
                data: buildPayLaterSchedule(id, loan, fields),
            });
            return debt.productImageUrl;
        });
    } catch (e) {
        await removeProductImage(uploaded);
        throw e;
    }

    if (uploaded) await removeProductImage(previousImage);
    return { ok: true };
}

export async function createDebt(formData: FormData): Promise<ActionResult> {
    if (!(await isAdmin())) return FORBIDDEN;

    const userId = String(formData.get("userId") ?? "");
    const loanId = String(formData.get("loanId") ?? "");

    try {
        const [user, loan] = await Promise.all([
            prisma.user.findUnique({ where: { id: userId } }),
            prisma.loan.findUnique({ where: { id: loanId } }),
        ]);
        if (!user) return { ok: false, error: "ไม่พบผู้ใช้งาน" };
        if (!loan || !loan.active)
            return {
                ok: false,
                error: "ไม่พบสินเชื่อหรือสินเชื่อถูกปิดใช้งาน",
            };

        if (loan.type === "PAY_LATER") {
            const res = await createPayLaterDebt(userId, loan, formData);
            if (!res.ok) return res;
            revalidate();
            return { ok: true };
        }

        const parsed = parseDebtForm(formData, loanTerms(loan));
        if (!parsed.ok) return parsed;
        const fields = parsed.data;

        await prisma.$transaction(async (tx) => {
            // The balance check is atomic inside drawFromLoan.
            await drawFromLoan(tx, loanId, fields.amount);
            const debt = await tx.debt.create({
                data: {
                    userId,
                    loanId,
                    amount: fields.amount,
                    installments: fields.installments,
                    interestStartDate: toDate(fields.disbursementDate),
                },
            });
            await tx.installment.createMany({
                data: buildSchedule(debt.id, loan, fields),
            });
        });

        revalidate();
        return { ok: true };
    } catch (e) {
        return fail(e);
    }
}

export async function updateDebt(
    id: string,
    formData: FormData,
): Promise<ActionResult> {
    if (!(await isAdmin())) return FORBIDDEN;

    try {
        // A loan's type never changes, so this can be read before locking.
        const target = await prisma.debt.findUnique({
            where: { id },
            include: { loan: true },
        });
        if (!target) return { ok: false, error: "ไม่พบรายการหนี้" };
        if (target.loan.type === "PAY_LATER") {
            const res = await updatePayLaterDebt(id, target.loan, formData);
            if (!res.ok) return res;
            revalidate();
            return { ok: true };
        }

        const result = await prisma.$transaction(
            async (tx): Promise<ActionResult> => {
                // Serializes with payInstallment/deleteDebt on this debt, so a
                // payment can't land between the paid check and the rebuild.
                await lockRow(tx, "Debt", id);
                const debt = await tx.debt.findUnique({
                    where: { id },
                    include: { loan: true },
                });
                if (!debt) throw new ActionError("ไม่พบรายการหนี้");

                const parsed = parseDebtForm(formData, loanTerms(debt.loan));
                if (!parsed.ok) return parsed;
                const fields = parsed.data;

                const paidCount = await tx.installment.count({
                    where: { debtId: id, paid: true },
                });
                if (paidCount > 0)
                    throw new ActionError(
                        "ไม่สามารถแก้ไขได้ เนื่องจากมีการชำระงวดแล้ว",
                    );

                await adjustLoanBalance(
                    tx,
                    debt.loanId,
                    Number(debt.amount) - Number(fields.amount),
                );
                await tx.debt.update({
                    where: { id },
                    data: {
                        amount: fields.amount,
                        installments: fields.installments,
                        interestStartDate: toDate(fields.disbursementDate),
                    },
                });
                await tx.installment.deleteMany({ where: { debtId: id } });
                await tx.installment.createMany({
                    data: buildSchedule(id, debt.loan, fields),
                });
                return { ok: true };
            },
        );
        if (!result.ok) return result;

        revalidate();
        return { ok: true };
    } catch (e) {
        return fail(e);
    }
}

export async function deleteDebt(id: string): Promise<ActionResult> {
    if (!(await isAdmin())) return FORBIDDEN;

    try {
        const productImage = await prisma.$transaction(async (tx) => {
            await lockRow(tx, "Debt", id);
            const debt = await tx.debt.findUnique({ where: { id } });
            if (!debt) throw new ActionError("ไม่พบรายการหนี้");

            const { _sum } = await tx.installment.aggregate({
                where: { debtId: id, paid: false },
                _sum: { principal: true },
            });
            await returnToLoan(tx, debt.loanId, Number(_sum.principal) ?? 0);

            await tx.debt.delete({ where: { id } });
            return debt.productImageUrl;
        });

        await removeProductImage(productImage);
        revalidate();
        return { ok: true };
    } catch (e) {
        return fail(e);
    }
}

/** Upper bound per call; LINE push is one request per recipient. */
const MAX_BULK_REMIND = 200;

/**
 * @param throughMonth "YYYY-MM": remind every unpaid installment due up to the
 * end of that month, instead of only what is due by today.
 */
export async function remindDebts(
    ids: string[],
    throughMonth?: string,
): Promise<BulkRemindResult> {
    if (!(await isAdmin())) return { ok: false, error: "Forbidden" };
    if (throughMonth !== undefined && !MONTH_RE.test(throughMonth))
        return { ok: false, error: "เดือนไม่ถูกต้อง" };

    const unique = [...new Set(ids)];
    if (unique.length === 0)
        return { ok: false, error: "กรุณาเลือกรายการหนี้อย่างน้อย 1 รายการ" };
    if (unique.length > MAX_BULK_REMIND)
        return {
            ok: false,
            error: `ส่งได้ครั้งละไม่เกิน ${MAX_BULK_REMIND} รายการ`,
        };

    try {
        const debts = await prisma.debt.findMany({
            where: { id: { in: unique }, status: "ACTIVE" },
            include: {
                user: { select: { name: true } },
                loan: { select: { name: true, type: true } },
                installmentItems: { orderBy: { dueDate: "asc" } },
            },
        });

        const todayIso = today();
        const byUser = new Map<
            string,
            { userName: string | null; items: ReminderItem[] }
        >();
        for (const debt of debts) {
            const rows = debt.installmentItems.map((r, i) => ({
                no: i + 1,
                amount: Number(r.amount),
                dueDate: toIso(r.dueDate),
                paid: r.paid,
            }));
            const group = byUser.get(debt.userId) ?? {
                userName: debt.user.name,
                items: [],
            };
            for (const r of remindInstallments(rows, todayIso, throughMonth)) {
                group.items.push({
                    loanName: debt.loan.name,
                    productName:
                        debt.loan.type === "PAY_LATER"
                            ? debt.productName
                            : null,
                    borrowed: Number(debt.amount),
                    installmentNo: r.no,
                    installmentCount: rows.length,
                    amount: r.amount,
                    dueIso: r.dueDate,
                    status: dueStatus(r.dueDate, todayIso),
                });
            }
            if (group.items.length > 0) byUser.set(debt.userId, group);
        }
        if (byUser.size === 0)
            return {
                ok: false,
                error: throughMonth
                    ? "ไม่มีงวดที่ต้องชำระในช่วงนี้"
                    : "รายการหนี้ที่เลือกชำระครบทุกงวดแล้ว",
            };

        const groups = [...byUser].map(([userId, g]) => {
            const items = g.items.toSorted((a, b) =>
                a.dueIso.localeCompare(b.dueIso),
            );
            return {
                userId,
                userName: g.userName,
                items,
                total: sumAmount(items),
            };
        });

        const results = await Promise.all(
            groups.map((g) => pushMessage(g.userId, [summaryMessage(g)])),
        );

        const sent = groups.filter((_, i) => results[i].ok);
        const failed = groups.flatMap((g, i) => {
            const r = results[i];
            return r.ok
                ? []
                : [{ name: g.userName ?? "ไม่ระบุชื่อ", error: r.error }];
        });

        return {
            ok: true,
            sentUsers: sent.length,
            sentItems: sent.reduce((n, g) => n + g.items.length, 0),
            sentTotal: sumAmount(sent.map((g) => ({ amount: g.total }))),
            failed,
        };
    } catch (e) {
        return { ok: false, error: errorMessage(e) };
    }
}

/**
 * Marks `ids` paid, all or none: returns each one's principal to its loan and
 * closes any debt left with nothing unpaid.
 */
async function markPaid(tx: Prisma.TransactionClient, ids: string[]) {
    const NOT_FOUND = "ไม่พบงวดที่ต้องการชำระ";

    const targets = await tx.installment.findMany({
        where: { id: { in: ids } },
        select: { debtId: true },
    });
    if (targets.length !== ids.length) throw new ActionError(NOT_FOUND);

    // Same lock as updateDebt/deleteDebt: no rebuild or delete mid-payment.
    // Sorted, so two overlapping payments lock in the same order.
    const debtIds = [...new Set(targets.map((t) => t.debtId))].sort();
    for (const id of debtIds) await lockRow(tx, "Debt", id);

    const { count } = await tx.installment.updateMany({
        where: { id: { in: ids }, paid: false },
        data: { paid: true, paidAt: new Date() },
    });
    if (count !== ids.length) {
        const exists = await tx.installment.count({
            where: { id: { in: ids } },
        });
        throw new ActionError(
            exists !== ids.length
                ? NOT_FOUND
                : ids.length === 1
                  ? "งวดนี้ชำระแล้ว"
                  : "มีบางงวดชำระไปแล้ว กรุณาลองใหม่อีกครั้ง",
        );
    }

    const paid = await tx.installment.findMany({
        where: { id: { in: ids } },
        select: { principal: true, debt: { select: { loanId: true } } },
    });
    const byLoan = new Map<string, number>();
    for (const p of paid)
        byLoan.set(
            p.debt.loanId,
            (byLoan.get(p.debt.loanId) ?? 0) + p.principal.toNumber(),
        );
    for (const loanId of [...byLoan.keys()].sort())
        await returnToLoan(tx, loanId, byLoan.get(loanId)!);

    const stillOwing = await tx.installment.groupBy({
        by: ["debtId"],
        where: { debtId: { in: debtIds }, paid: false },
    });
    const owing = new Set(stillOwing.map((r) => r.debtId));
    const settled = debtIds.filter((id) => !owing.has(id));
    if (settled.length > 0)
        await tx.debt.updateMany({
            where: { id: { in: settled } },
            data: { status: "PAID" },
        });
}

export async function payInstallment(
    installmentId: string,
): Promise<ActionResult> {
    return payInstallments([installmentId]);
}

/** Pays several installments at once, across any of the debtor's debts. */
export async function payInstallments(
    installmentIds: string[],
): Promise<ActionResult> {
    if (!(await isAdmin())) return FORBIDDEN;

    if (
        !Array.isArray(installmentIds) ||
        installmentIds.length === 0 ||
        !installmentIds.every((id) => typeof id === "string")
    )
        return { ok: false, error: "ไม่พบงวดที่ต้องการชำระ" };
    const ids = [...new Set(installmentIds)];

    try {
        await prisma.$transaction((tx) => markPaid(tx, ids));
        revalidate();
        return { ok: true };
    } catch (e) {
        return fail(e);
    }
}

/** Largest value a Decimal(12,2) column holds. */
const MAX_AMOUNT = 9_999_999_999.99;

/**
 * Changes what an unpaid installment asks for. Only `amount` moves: the
 * principal it returns to the loan on payment stays as scheduled.
 */
export async function updateInstallmentAmount(
    installmentId: string,
    amount: number,
): Promise<ActionResult> {
    if (!(await isAdmin())) return FORBIDDEN;

    if (
        !Number.isFinite(amount) ||
        amount <= 0 ||
        amount > MAX_AMOUNT ||
        // Tolerance, not equality: 1.15 * 100 is 114.99999999999999.
        Math.abs(Math.round(amount * 100) - amount * 100) > 1e-6
    )
        return {
            ok: false,
            error: "กรุณากรอกจำนวนเงินมากกว่า 0 และไม่เกินทศนิยม 2 ตำแหน่ง",
        };

    try {
        await prisma.$transaction(async (tx) => {
            const target = await tx.installment.findUnique({
                where: { id: installmentId },
                select: { debtId: true },
            });
            if (!target) throw new ActionError("ไม่พบงวดที่ต้องการแก้ไข");

            // Same lock as payInstallment: a payment can't land mid-edit.
            await lockRow(tx, "Debt", target.debtId);

            const { count } = await tx.installment.updateMany({
                where: { id: installmentId, paid: false },
                data: { amount },
            });
            if (count === 0)
                throw new ActionError("งวดนี้ชำระแล้ว ไม่สามารถแก้ไขได้");
        });

        revalidate();
        return { ok: true };
    } catch (e) {
        return fail(e);
    }
}
