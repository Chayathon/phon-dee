"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { isAdmin } from "@/lib/guard";
import { ActionError, FORBIDDEN, fail, type ActionResult } from "@/lib/action";
import { baht } from "@/lib/format";
import { roundMoney } from "@/lib/interest";
import { adjustLoanBalance, lockRow } from "@/lib/loan-balance";
import {
    deleteLoanImage,
    uploadLoanImage,
} from "@/app/(main)/manage/loans/lib/loan-image";
import { parseLoanForm } from "@/app/actions/loans/loan.parsers";

async function removeImage(url: string) {
    try {
        await deleteLoanImage(url);
    } catch (e) {
        console.error("Failed to delete loan image", url, e);
    }
}

export async function createLoan(formData: FormData): Promise<ActionResult> {
    if (!(await isAdmin())) return FORBIDDEN;

    const parsed = parseLoanForm(formData);
    if (!parsed.ok) return parsed;

    const { image, ...fields } = parsed.data;

    try {
        const imageUrl = image ? await uploadLoanImage(image) : null;
        try {
            await prisma.loan.create({
                data: {
                    ...fields,
                    imageUrl,
                    availableAmount: fields.maxAmount,
                },
            });
        } catch (e) {
            if (imageUrl) await removeImage(imageUrl);
            throw e;
        }

        revalidatePath("/manage/loans");
        return { ok: true };
    } catch (e) {
        return fail(e);
    }
}

export async function updateLoan(
    id: string,
    formData: FormData,
): Promise<ActionResult> {
    if (!(await isAdmin())) return FORBIDDEN;

    const parsed = parseLoanForm(formData);
    if (!parsed.ok) return parsed;
    const { image, ...fields } = parsed.data;

    try {
        // Upload before the transaction so it doesn't hold the row lock.
        const uploaded = image ? await uploadLoanImage(image) : null;

        let previousImage: string | null;
        try {
            previousImage = await prisma.$transaction(async (tx) => {
                await lockRow(tx, "Loan", id);
                const existing = await tx.loan.findUnique({ where: { id } });
                if (!existing) throw new ActionError("ไม่พบสินเชื่อ");
                if (existing.type !== fields.type)
                    throw new ActionError("ไม่สามารถเปลี่ยนประเภทสินเชื่อได้");

                const oldMax = Number(existing.maxAmount);
                await adjustLoanBalance(
                    tx,
                    id,
                    fields.maxAmount - oldMax,
                    (available) =>
                        `จำนวนเงินสูงสุดต้องไม่น้อยกว่ายอดที่ถูกเบิกไปแล้ว (${baht(roundMoney(oldMax - available))})`,
                );

                await tx.loan.update({
                    where: { id },
                    data: {
                        ...fields,
                        imageUrl: uploaded ?? existing.imageUrl,
                    },
                });
                return existing.imageUrl;
            });
        } catch (e) {
            if (uploaded) await removeImage(uploaded);
            throw e;
        }

        if (uploaded && previousImage) await removeImage(previousImage);

        revalidatePath("/manage/loans");
        return { ok: true };
    } catch (e) {
        return fail(e);
    }
}

export async function setLoanActive(
    id: string,
    active: boolean,
): Promise<ActionResult> {
    if (!(await isAdmin())) return FORBIDDEN;
    try {
        const { count } = await prisma.loan.updateMany({
            where: { id },
            data: { active },
        });
        if (count === 0) return { ok: false, error: "ไม่พบสินเชื่อ" };

        revalidatePath("/manage/loans");
        return { ok: true };
    } catch (e) {
        return fail(e);
    }
}

export async function deleteLoan(id: string): Promise<ActionResult> {
    if (!(await isAdmin())) return FORBIDDEN;

    try {
        const existing = await prisma.loan.findUnique({
            where: { id },
            include: {
                _count: { select: { debts: true, loanApplications: true } },
            },
        });
        if (!existing) return { ok: false, error: "ไม่พบสินเชื่อ" };

        if (existing._count.debts > 0 || existing._count.loanApplications > 0)
            return {
                ok: false,
                error: "ไม่สามารถลบได้ เนื่องจากมีลูกหนี้หรือคำขอกู้ที่ใช้สินเชื่อนี้อยู่ ให้ปิดใช้งานแทน",
            };

        await prisma.loan.delete({ where: { id } });

        if (existing.imageUrl) await removeImage(existing.imageUrl);

        revalidatePath("/manage/loans");
        return { ok: true };
    } catch (e) {
        return fail(e);
    }
}
