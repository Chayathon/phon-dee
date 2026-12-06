import "server-only";

import prisma from "@/lib/prisma";
import { isAdmin } from "@/lib/guard";
import { toFileUrl } from "@/lib/file";
import type { LoanItem } from "@/app/actions/loans/loan.types";

export async function listLoans(): Promise<LoanItem[]> {
    if (!(await isAdmin())) return [];

    const loans = await prisma.loan.findMany({
        orderBy: { createdAt: "desc" },
        include: {
            _count: {
                select: {
                    debts: {
                        where: { installmentItems: { some: { paid: false } } },
                    },
                },
            },
        },
    });

    return loans.map((l) => ({
        id: l.id,
        name: l.name,
        type: l.type,
        imageUrl: l.imageUrl && toFileUrl(l.imageUrl),
        minAmount: Number(l.minAmount),
        maxAmount: Number(l.maxAmount),
        availableAmount: Number(l.availableAmount),
        frequency: l.frequency,
        interestMethod: l.interestMethod,
        interestRate: l.interestRate,
        installments: l.installments,
        active: l.active,
        openDebtCount: l._count.debts,
    }));
}
