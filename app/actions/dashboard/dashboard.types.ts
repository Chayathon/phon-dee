import type { LoanType } from "@/app/actions/loans/loan.types";

/** One month of money in: what came in, what's late and what's still to come. */
export type MonthFlow = {
    /** "YYYY-MM" */
    month: string;
    /** Installments paid during this month (by payment date). */
    collected: number;
    /** Unpaid installments due this month whose due date has passed. */
    overdue: number;
    /** Unpaid installments due this month that aren't due yet. */
    scheduled: number;
};

/** What one debtor owes in one month, across all their active debts. */
export type DueCell = {
    /** Unpaid installments due this month. */
    amount: number;
    count: number;
    /** Of `amount`, how much is already past its due date. */
    overdue: number;
    /** Earliest unpaid due date this month. */
    nextDue: string | null;
    /** Installments due this month that are already paid. */
    paid: number;
};

export type DebtorDueRow = {
    userId: string;
    name: string | null;
    picture: string | null;
    activeDebts: number;
    /** Unpaid installments due before the first month shown. */
    arrears: number;
    arrearsCount: number;
    /** Oldest unpaid due date among the arrears. */
    arrearsSince: string | null;
    /** One per `DebtorSchedule.months`. */
    cells: DueCell[];
    /** Everything still unpaid, including months beyond the table. */
    remaining: number;
};

export type DebtorSchedule = {
    /** "YYYY-MM", starting with the current month. */
    months: string[];
    rows: DebtorDueRow[];
};

export type LoanPortfolio = {
    id: string;
    name: string;
    type: LoanType;
    imageUrl: string | null;
    active: boolean;
    availableAmount: number;
    activeDebts: number;
    /** Principal still out with debtors. */
    outstandingPrincipal: number;
    overdueAmount: number;
};

export type DashboardData = {
    today: string;
    /** Every debt, paid off or not. */
    portfolio: {
        /** Unpaid installments (principal + interest) on active debts. */
        outstanding: number;
        outstandingPrincipal: number;
        /** Every installment ever paid. */
        collected: number;
        activeDebts: number;
        /** Debtors with at least one active debt. */
        debtors: number;
    };
    thisMonth: {
        /** Paid during this month, whatever the due date. */
        collected: number;
        lastMonthCollected: number;
        /** Principal of debts created this month. */
        lent: number;
        lastMonthLent: number;
        newDebts: number;
    };
    /** Unpaid installments on active debts more than `days` past due. */
    longOverdue: {
        days: number;
        amount: number;
        installments: number;
        debtors: number;
    };
    capacity: {
        /** Available amount across active loan products. */
        available: number;
        activeLoans: number;
    };
    flow: MonthFlow[];
    debtorSchedule: DebtorSchedule;
    loans: LoanPortfolio[];
};
