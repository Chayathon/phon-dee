import {
    type Frequency,
    type InterestMethod,
    PERIODS_PER_YEAR,
} from "@/lib/constants/loan";
import { addPeriods, daysUntil } from "@/lib/date";

/** Day count for odd-days interest (simple interest, Actual/365). */
const DAYS_PER_YEAR = 365;

export type InstallmentInput = {
    principal: number;
    annualRate: number;
    installments: number;
    frequency: Frequency;
    method: InterestMethod;
    roundUp?: boolean;
    /**
     * Days between the interest start date and the start of the first regular
     * period (see `oddDays`). Interest for them is added to the first
     * installment; negative days reduce it.
     */
    extraDays?: number;
};

export type InstallmentResult = {
    /** Regular payment, every installment except the first. */
    payment: number;
    rawPayment: number;
    /** First installment: `payment` plus the odd-days interest. */
    firstPayment: number;
    /** Odd-days interest included in `firstPayment` (may be negative). */
    extraInterest: number;
    totalPayment: number;
    totalInterest: number;
};

/** Round to satang (2 decimals). */
export function roundMoney(n: number): number {
    return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Round up to the next multiple of 10: 1,740.34 → 1,750 and 1,791.67 → 1,800.
 * Values already on a multiple of 10 are kept (1,750.00 → 1,750). The input is
 * rounded to satang first so float noise like 1750.0000000001 doesn't become 1,760.
 */
export function roundUpToTen(n: number): number {
    return Math.ceil(roundMoney(n) / 10) * 10;
}

/**
 * Whether a schedule was built with `roundUp`, read off its regular payment.
 * `roundUp` isn't stored, so the edit form and the server both infer it this way.
 */
export function isRoundedPayment(payment: number): boolean {
    return payment % 10 === 0;
}

/** Interest rate per period, as a fraction (15% p.a. monthly → 0.0125). */
export function periodicRate(annualRate: number, frequency: Frequency): number {
    return annualRate / 100 / PERIODS_PER_YEAR[frequency];
}

/**
 * Standard PMT for an amortizing loan (Effective Rate / ลดต้นลดดอก):
 *
 *     PMT = P × r / (1 − (1 + r)^−n)
 *
 * where `r` is the periodic rate and `n` the number of periods. At `r = 0` it
 * reduces to `P / n`.
 */
export function pmt(rate: number, periods: number, principal: number): number {
    if (rate === 0) return principal / periods;
    return (principal * rate) / (1 - Math.pow(1 + rate, -periods));
}

/**
 * Flat Rate (คงที่): interest is charged on the full principal for every
 * period, then spread evenly:
 *
 *     PMT = P × (1 + r × n) / n
 */
export function flatPayment(
    rate: number,
    periods: number,
    principal: number,
): number {
    return (principal * (1 + rate * periods)) / periods;
}

/**
 * Days from the interest start date to the start of the first regular period
 * (one period before the first due date). Positive when interest starts
 * earlier, so the first period is longer than usual; negative when shorter.
 */
export function oddDays(
    interestStartDate: string,
    firstDueDate: string,
    frequency: Frequency,
): number {
    const periodStart = addPeriods(firstDueDate, -1, frequency);
    return daysUntil(periodStart, interestStartDate);
}

/** Interest start date that gives no odd days: one period before the first due date. */
export function defaultInterestStartDate(
    firstDueDate: string,
    frequency: Frequency,
): string {
    return addPeriods(firstDueDate, -1, frequency);
}

/** Per-installment payment and totals for a loan's terms. */
export function calculateInstallment({
    principal,
    annualRate,
    installments,
    frequency,
    method,
    roundUp = true,
    extraDays = 0,
}: InstallmentInput): InstallmentResult {
    if (!(principal > 0) || !Number.isInteger(installments) || installments < 1)
        return {
            payment: 0,
            rawPayment: 0,
            firstPayment: 0,
            extraInterest: 0,
            totalPayment: 0,
            totalInterest: 0,
        };

    const rate = periodicRate(annualRate, frequency);
    const exact =
        method === "FLAT"
            ? flatPayment(rate, installments, principal)
            : pmt(rate, installments, principal);

    const rawPayment = roundMoney(exact);
    const payment = roundUp ? roundUpToTen(exact) : rawPayment;

    // Simple daily interest on the full principal (still outstanding during
    // the first period). A shorter first period can at most cancel that
    // period's interest, never eat into principal.
    const extraInterest = roundMoney(
        Math.max(
            (principal * annualRate * extraDays) / 100 / DAYS_PER_YEAR,
            -principal * rate,
        ),
    );
    const firstExact = exact + extraInterest;
    const firstPayment =
        extraInterest === 0
            ? payment
            : roundUp
              ? roundUpToTen(firstExact)
              : roundMoney(firstExact);
    const totalPayment = roundMoney(
        payment * (installments - 1) + firstPayment,
    );

    return {
        payment,
        rawPayment,
        firstPayment,
        extraInterest,
        totalPayment,
        totalInterest: roundMoney(totalPayment - principal),
    };
}

/**
 * Split the principal equally across installments; the last one takes the
 * rounding remainder so the total is exact.
 */
export function principalSchedule(
    principal: number,
    installments: number,
): number[] {
    if (!(principal > 0) || !Number.isInteger(installments) || installments < 1)
        return [];

    const share = roundMoney(principal / installments);
    const shares = Array<number>(installments).fill(share);
    shares[installments - 1] = roundMoney(
        principal - share * (installments - 1),
    );

    return shares;
}
