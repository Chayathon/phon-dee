import { roundMoney } from "@/lib/interest";

export type DueStatus = "OVERDUE" | "TODAY";

type ScheduleRow = {
    no: number;
    amount: number;
    dueDate: string;
    paid: boolean;
};

export function dueStatus(dueIso: string, todayIso: string): DueStatus | null {
    if (dueIso < todayIso) return "OVERDUE";
    if (dueIso === todayIso) return "TODAY";
    return null;
}

export function dueInstallments<T extends ScheduleRow>(
    rows: T[],
    todayIso: string,
): T[] {
    const unpaid = rows.filter((r) => !r.paid);
    const due = unpaid.filter((r) => r.dueDate <= todayIso);
    return due.length > 0 ? due : unpaid.slice(0, 1);
}

/** "YYYY-MM" */
export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Unpaid installments due on or before the end of `month` ("YYYY-MM"). */
export function dueThroughMonth<T extends ScheduleRow>(
    rows: T[],
    month: string,
): T[] {
    return rows.filter((r) => !r.paid && r.dueDate.slice(0, 7) <= month);
}

/**
 * Installments a reminder covers. With `throughMonth`, every unpaid one due
 * up to the end of that month; otherwise whatever is due by today, or the
 * next one if nothing is.
 */
export function remindInstallments<T extends ScheduleRow>(
    rows: T[],
    todayIso: string,
    throughMonth?: string,
): T[] {
    return throughMonth
        ? dueThroughMonth(rows, throughMonth)
        : dueInstallments(rows, todayIso);
}

export const sumAmount = (rows: { amount: number }[]) =>
    roundMoney(rows.reduce((total, r) => total + r.amount, 0));
