import "server-only";

import prisma from "@/lib/prisma";
import { isAdmin } from "@/lib/guard";
import { toIso } from "@/lib/date";
import type { DebtorItem } from "@/app/actions/debtors/debtor.types";

export async function listDebtors(): Promise<DebtorItem[]> {
    if (!(await isAdmin())) return [];

    const [users, active] = await Promise.all([
        prisma.user.findMany({
            orderBy: [{ role: "asc" }, { name: "asc" }],
            select: {
                id: true,
                name: true,
                picture: true,
                role: true,
                createdAt: true,
                _count: { select: { debts: true } },
            },
        }),
        prisma.debt.groupBy({
            by: ["userId"],
            where: { status: "ACTIVE" },
            _count: { _all: true },
        }),
    ]);

    const activeByUser = new Map(active.map((a) => [a.userId, a._count._all]));

    return users
        .map((u) => ({
            id: u.id,
            name: u.name,
            picture: u.picture,
            role: u.role,
            createdAt: toIso(u.createdAt),
            activeDebts: activeByUser.get(u.id) ?? 0,
            totalDebts: u._count.debts,
        }))
        .sort((a, b) => b.activeDebts - a.activeDebts);
}
