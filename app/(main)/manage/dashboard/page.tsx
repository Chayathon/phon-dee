import { Suspense } from "react";
import { getDashboard } from "@/app/actions/dashboard/dashboard.queries";
import { BalanceHero } from "@/components/debt/balance-hero";
import { thaiDate } from "@/lib/date";
import { baht, percent } from "@/lib/format";
import { CashFlowChart } from "./_components/cash-flow-chart";
import { DashboardSkeleton } from "./_components/dashboard-skeleton";
import { DebtorScheduleCard } from "./_components/debtor-schedule-card";
import { KpiTiles } from "./_components/kpi-tiles";
import { LoanPortfolioCard } from "./_components/loan-portfolio-card";
import { MonthDueCard } from "./_components/month-due-card";
import { RecentPaymentsCard } from "./_components/recent-payments-card";
import { StatusCard } from "./_components/status-card";

async function Dashboard() {
    const data = await getDashboard();
    if (!data) return null;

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
                    today={data.today}
                />
            </div>

            <KpiTiles data={data} />

            <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <CashFlowChart
                    flow={data.flow}
                    currentMonth={data.today.slice(0, 7)}
                />
                <StatusCard
                    counts={data.statusCounts}
                    thisMonth={data.thisMonth}
                />
            </div>

            <DebtorScheduleCard schedule={data.debtorSchedule} />

            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <LoanPortfolioCard loans={data.loans} />
                <RecentPaymentsCard
                    payments={data.recentPayments}
                    today={data.today}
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
