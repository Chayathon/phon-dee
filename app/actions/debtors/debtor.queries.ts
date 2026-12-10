import "server-only";

import prisma from "@/lib/prisma";
import { isAdmin } from "@/lib/guard";
import { toFileUrl } from "@/lib/file";
import { toIso, today } from "@/lib/date";
import { defaultInterestStartDate, roundMoney } from "@/lib/interest";
import type {
    DebtorInstallment,
    DebtorItem,
    UserOption,
} from "@/app/actions/debtors/debtor.types";

export async function listUsers(): Promise<UserOption[]> {
    if (!(await isAdmin())) return [];

    return prisma.user.findMany({
        where: { role: "USER" },
        select: { id: true, name: true, picture: true },
        orderBy: { name: "asc" },
    });
}

export async function listDebtors(): Promise<DebtorItem[]> {
    if (!(await isAdmin())) return [];

    const debts = await prisma.debt.findMany({
        orderBy: { createdAt: "desc" },
        include: {
            user: { select: { name: true, picture: true } },
            loan: { select: { name: true, type: true, frequency: true } },
            installmentItems: { orderBy: { dueDate: "asc" } },
        },
    });

    const todayIso = today();
    const sum = (rows: DebtorInstallment[], key: "amount" | "principal") =>
        roundMoney(rows.reduce((total, r) => total + r[key], 0));

    return debts.map((d) => {
        const schedule: DebtorInstallment[] = d.installmentItems.map(
            (r, i) => ({
                id: r.id,
                no: i + 1,
                amount: Number(r.amount),
                principal: Number(r.principal),
                dueDate: toIso(r.dueDate),
                paid: r.paid,
                overdue: !r.paid && toIso(r.dueDate) < todayIso,
            }),
        );

        const unpaid = schedule.filter((s) => !s.paid);

        return {
            id: d.id,
            status: d.status,
            userId: d.userId,
            userName: d.user.name,
            userPicture: d.user.picture,
            loanId: d.loanId,
            loanName: d.loan.name,
            loanType: d.loan.type,
            frequency: d.loan.frequency,
            amount: Number(d.amount),
            installments: d.installments,
            payment: schedule.at(-1)?.amount ?? 0,
            paidCount: schedule.length - unpaid.length,
            firstDueDate: schedule[0]?.dueDate ?? "",
            interestStartDate: d.interestStartDate
                ? toIso(d.interestStartDate)
                : schedule[0]
                  ? defaultInterestStartDate(
                        schedule[0].dueDate,
                        d.loan.frequency,
                    )
                  : "",
            overdueCount: schedule.filter((s) => s.overdue).length,
            nextDue: unpaid[0] ? { dueDate: unpaid[0].dueDate } : null,
            paidAmount: sum(
                schedule.filter((s) => s.paid),
                "amount",
            ),
            remaining: sum(unpaid, "amount"),
            outstandingPrincipal: sum(unpaid, "principal"),
            schedule,
            product:
                d.loan.type === "PAY_LATER" && d.productName
                    ? {
                          name: d.productName,
                          url: d.productUrl,
                          imageUrl: d.productImageUrl
                              ? toFileUrl(d.productImageUrl)
                              : null,
                          purchaseDate: d.interestStartDate
                              ? toIso(d.interestStartDate)
                              : "",
                      }
                    : null,
        };
    });
}
