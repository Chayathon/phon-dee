import "server-only";

import prisma from "@/lib/prisma";
import { isAdmin } from "@/lib/guard";
import { toFileUrl } from "@/lib/file";
import { addMonths, bangkokIso, toIso, today } from "@/lib/date";
import { roundMoney } from "@/lib/interest";
import { debtStatus } from "@/components/debt/status-badge";
import type {
    DashboardData,
    DebtorDueRow,
    LoanPortfolio,
    MonthFlow,
    RecentPayment,
} from "@/app/actions/dashboard/dashboard.types";

const MONTHS_BACK = 5;
const MONTHS_AHEAD = 6;
const RECENT_PAYMENTS = 6;
const SCHEDULE_MONTHS = 6;

export async function getDashboard(): Promise<DashboardData | null> {
    if (!(await isAdmin())) return null;

    const [debts, loans] = await Promise.all([
        prisma.debt.findMany({
            select: {
                id: true,
                status: true,
                userId: true,
                loanId: true,
                installments: true,
                productName: true,
                user: { select: { name: true, picture: true } },
                loan: { select: { name: true } },
                installmentItems: {
                    orderBy: { dueDate: "asc" },
                    select: {
                        id: true,
                        amount: true,
                        principal: true,
                        dueDate: true,
                        paid: true,
                        paidAt: true,
                    },
                },
            },
        }),
        prisma.loan.findMany({
            orderBy: [{ active: "desc" }, { createdAt: "asc" }],
            select: {
                id: true,
                name: true,
                type: true,
                imageUrl: true,
                active: true,
                availableAmount: true,
            },
        }),
    ]);

    const todayIso = today();
    const thisMonth = todayIso.slice(0, 7);
    const lastMonth = addMonths(thisMonth, -1);

    const flow = new Map<string, MonthFlow>();
    for (let i = -MONTHS_BACK; i <= MONTHS_AHEAD; i++) {
        const month = addMonths(thisMonth, i);
        flow.set(month, { month, collected: 0, overdue: 0, scheduled: 0 });
    }

    const portfolio = {
        outstanding: 0,
        outstandingPrincipal: 0,
        collected: 0,
        activeDebts: 0,
        debtors: 0,
    };
    const month = {
        collected: 0,
        lastMonthCollected: 0,
        due: 0,
        dueCollected: 0,
    };
    const overdue = { amount: 0, installments: 0 };
    const overdueDebtors = new Set<string>();
    const dueToday = { amount: 0, installments: 0 };
    const dueTodayDebtors = new Set<string>();
    const activeDebtors = new Set<string>();
    const statusCounts: DashboardData["statusCounts"] = {
        overdue: 0,
        today: 0,
        active: 0,
        done: 0,
    };
    const byLoan = new Map<
        string,
        Pick<
            LoanPortfolio,
            "activeDebts" | "outstandingPrincipal" | "overdueAmount"
        >
    >();

    const scheduleMonths = Array.from({ length: SCHEDULE_MONTHS }, (_, i) =>
        addMonths(thisMonth, i),
    );
    const debtorRows = new Map<string, DebtorDueRow>();
    const payments: { at: number; item: RecentPayment }[] = [];

    for (const d of debts) {
        const active = d.status === "ACTIVE";
        const loanStats = byLoan.get(d.loanId) ?? {
            activeDebts: 0,
            outstandingPrincipal: 0,
            overdueAmount: 0,
        };
        byLoan.set(d.loanId, loanStats);
        if (active) {
            portfolio.activeDebts++;
            loanStats.activeDebts++;
            activeDebtors.add(d.userId);
        }

        // Only active debts feed the who-pays-what table.
        let debtorRow = active ? debtorRows.get(d.userId) : undefined;
        if (active && !debtorRow) {
            debtorRow = {
                userId: d.userId,
                name: d.user.name,
                picture: d.user.picture,
                activeDebts: 0,
                arrears: 0,
                arrearsCount: 0,
                arrearsSince: null,
                cells: scheduleMonths.map(() => ({
                    amount: 0,
                    count: 0,
                    overdue: 0,
                    paid: 0,
                    nextDue: null,
                })),
                remaining: 0,
            };
            debtorRows.set(d.userId, debtorRow);
        }
        if (active && debtorRow) debtorRow.activeDebts++;

        let overdueCount = 0;
        let nextDue: string | null = null;

        d.installmentItems.forEach((row, i) => {
            const amount = row.amount.toNumber();
            const dueIso = toIso(row.dueDate);
            const dueMonth = dueIso.slice(0, 7);
            if (dueMonth === thisMonth) month.due += amount;
            const cell = debtorRow?.cells[scheduleMonths.indexOf(dueMonth)];

            if (row.paid) {
                // Older rows may predate `paidAt`; count them on their due date.
                const paidIso = row.paidAt ? bangkokIso(row.paidAt) : dueIso;
                const paidMonth = paidIso.slice(0, 7);
                portfolio.collected += amount;
                if (paidMonth === thisMonth) month.collected += amount;
                if (paidMonth === lastMonth) month.lastMonthCollected += amount;
                if (dueMonth === thisMonth) month.dueCollected += amount;
                if (cell) cell.paid += amount;
                const bucket = flow.get(paidMonth);
                if (bucket) bucket.collected += amount;
                if (row.paidAt) {
                    payments.push({
                        at: row.paidAt.getTime(),
                        item: {
                            id: row.id,
                            userName: d.user.name,
                            userPicture: d.user.picture,
                            loanName: d.loan.name,
                            no: i + 1,
                            installments: d.installments,
                            amount,
                            paidDate: paidIso,
                        },
                    });
                }
                return;
            }

            if (!active) return;
            const late = dueIso < todayIso;
            portfolio.outstanding += amount;
            portfolio.outstandingPrincipal += row.principal.toNumber();
            loanStats.outstandingPrincipal += row.principal.toNumber();
            nextDue ??= dueIso;

            if (debtorRow) {
                debtorRow.remaining += amount;
                if (dueMonth < thisMonth) {
                    debtorRow.arrears += amount;
                    debtorRow.arrearsCount++;
                    if (
                        !debtorRow.arrearsSince ||
                        dueIso < debtorRow.arrearsSince
                    )
                        debtorRow.arrearsSince = dueIso;
                } else if (cell) {
                    cell.amount += amount;
                    cell.count++;
                    if (late) cell.overdue += amount;
                    if (!cell.nextDue || dueIso < cell.nextDue)
                        cell.nextDue = dueIso;
                }
            }

            const bucket = flow.get(dueMonth);
            if (bucket) bucket[late ? "overdue" : "scheduled"] += amount;

            if (late) {
                overdueCount++;
                overdue.amount += amount;
                overdue.installments++;
                overdueDebtors.add(d.userId);
                loanStats.overdueAmount += amount;
            }
            if (dueIso === todayIso) {
                dueToday.amount += amount;
                dueToday.installments++;
                dueTodayDebtors.add(d.userId);
            }
        });

        statusCounts[
            debtStatus({
                status: d.status,
                overdueCount,
                nextDue: nextDue ? { dueDate: nextDue } : null,
            })
        ]++;
    }
    portfolio.debtors = activeDebtors.size;

    const activeLoans = loans.filter((l) => l.active);

    return {
        today: todayIso,
        portfolio: {
            ...portfolio,
            outstanding: roundMoney(portfolio.outstanding),
            outstandingPrincipal: roundMoney(portfolio.outstandingPrincipal),
            collected: roundMoney(portfolio.collected),
        },
        thisMonth: {
            collected: roundMoney(month.collected),
            lastMonthCollected: roundMoney(month.lastMonthCollected),
            due: roundMoney(month.due),
            dueCollected: roundMoney(month.dueCollected),
        },
        overdue: {
            amount: roundMoney(overdue.amount),
            installments: overdue.installments,
            debtors: overdueDebtors.size,
        },
        dueToday: {
            amount: roundMoney(dueToday.amount),
            installments: dueToday.installments,
            debtors: dueTodayDebtors.size,
        },
        capacity: {
            available: roundMoney(
                activeLoans.reduce(
                    (s, l) => s + l.availableAmount.toNumber(),
                    0,
                ),
            ),
            activeLoans: activeLoans.length,
        },
        statusCounts,
        flow: [...flow.values()].map((m) => ({
            month: m.month,
            collected: roundMoney(m.collected),
            overdue: roundMoney(m.overdue),
            scheduled: roundMoney(m.scheduled),
        })),
        debtorSchedule: {
            months: scheduleMonths,
            rows: [...debtorRows.values()]
                .map((r) => ({
                    ...r,
                    arrears: roundMoney(r.arrears),
                    remaining: roundMoney(r.remaining),
                    cells: r.cells.map((c) => ({
                        amount: roundMoney(c.amount),
                        count: c.count,
                        overdue: roundMoney(c.overdue),
                        paid: roundMoney(c.paid),
                        nextDue: c.nextDue,
                    })),
                }))
                // Most behind first, then whoever owes most this month.
                .sort(
                    (a, b) =>
                        b.arrears +
                            b.cells[0].overdue -
                            (a.arrears + a.cells[0].overdue) ||
                        b.cells[0].amount - a.cells[0].amount ||
                        (a.name ?? "").localeCompare(b.name ?? "", "th"),
                ),
        },
        loans: loans.map((l) => {
            const stats = byLoan.get(l.id);
            return {
                id: l.id,
                name: l.name,
                type: l.type,
                imageUrl: l.imageUrl && toFileUrl(l.imageUrl),
                active: l.active,
                availableAmount: l.availableAmount.toNumber(),
                activeDebts: stats?.activeDebts ?? 0,
                outstandingPrincipal: roundMoney(
                    stats?.outstandingPrincipal ?? 0,
                ),
                overdueAmount: roundMoney(stats?.overdueAmount ?? 0),
            };
        }),
        recentPayments: payments
            .sort((a, b) => b.at - a.at)
            .slice(0, RECENT_PAYMENTS)
            .map((p) => p.item),
    };
}
