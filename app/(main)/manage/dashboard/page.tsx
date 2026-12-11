import { Suspense } from "react";
import { getDashboard } from "@/app/actions/dashboard/dashboard.queries";
import { listDebts } from "@/app/actions/debts/debt.queries";
import type { DebtItem } from "@/app/actions/debts/debt.types";
import { BalanceHero } from "@/components/debt/balance-hero";
import { thaiDate } from "@/lib/date";
import { baht, percent } from "@/lib/format";
import { CashFlowChart } from "./_components/cash-flow-chart";
import { DashboardSkeleton } from "./_components/dashboard-skeleton";
import { DebtorScheduleCard } from "./_components/debtor-schedule-card";
import { KpiTiles } from "./_components/kpi-tiles";
import { LoanPortfolioCard } from "./_components/loan-portfolio-card";
import { MonthDueCard } from "./_components/month-due-card";

async function Dashboard() {
    const [data, debts] = await Promise.all([getDashboard(), listDebts()]);
    if (!data) return null;

    const debtsByUser: Record<string, DebtItem[]> = {};
    for (const d of debts) {
        if (d.status !== "ACTIVE") continue;
        (debtsByUser[d.userId] ??= []).push(d);
    }

    const { portfolio } = data;
    const lifetime = portfolio.collected + portfolio.outstanding;

    return (
        <div className="flex flex-col gap-4">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <BalanceHero
                    size="lg"
                    eyebrow={`ภาพรวม ณ ${thaiDate(data.today)}`}
                    label="ยอดลูกหนี้คงค้าง"
                    amount={portfolio.outstanding}
                    caption={
                        portfolio.activeDebts > 0
                            ? `เงินต้น ${baht(portfolio.outstandingPrincipal)} · ${portfolio.activeDebts} สัญญา จาก ${portfolio.debtors} คน`
                            : "ไม่มีสัญญาที่กำลังผ่อน"
                    }
                    progress={
                        lifetime > 0
                            ? {
                                  value: percent(portfolio.collected, lifetime),
                                  label: `รับชำระแล้ว ${baht(portfolio.collected)}`,
                              }
                            : undefined
                    }
                />
                <MonthDueCard
                    schedule={data.debtorSchedule}
                    debts={debtsByUser}
                    today={data.today}
                />
            </div>

            <KpiTiles data={data} />

            <DebtorScheduleCard schedule={data.debtorSchedule} />

            <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <CashFlowChart
                    flow={data.flow}
                    currentMonth={data.today.slice(0, 7)}
                />
                {/* The chart sets the row height; long loan lists scroll. */}
                <LoanPortfolioCard
                    loans={data.loans}
                    className="max-xl:max-h-96 xl:h-0 xl:min-h-full"
                />
            </div>
        </div>
    );
}

export default function DashboardPage() {
    return (
        <div className="flex flex-col gap-4 p-4">
            <Suspense fallback={<DashboardSkeleton />}>
                <Dashboard />
            </Suspense>
        </div>
    );
}
