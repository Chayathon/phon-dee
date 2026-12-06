export const FREQUENCIES = ["WEEKLY", "BIWEEKLY", "MONTHLY"] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export const FREQUENCY_LABELS: Record<Frequency, string> = {
    WEEKLY: "รายสัปดาห์",
    BIWEEKLY: "รายสองสัปดาห์",
    MONTHLY: "รายเดือน",
};

export const PERIODS_PER_YEAR: Record<Frequency, number> = {
    WEEKLY: 52,
    BIWEEKLY: 26,
    MONTHLY: 12,
};

export const INTEREST_METHODS = ["EFFECTIVE", "FLAT"] as const;
export type InterestMethod = (typeof INTEREST_METHODS)[number];

export const INTEREST_METHOD_LABELS: Record<InterestMethod, string> = {
    EFFECTIVE: "ลดต้นลดดอก (Effective Rate)",
    FLAT: "คงที่ (Flat Rate)",
};

export const LOAN_TYPES = ["STANDARD", "PAY_LATER"] as const;
export type LoanType = (typeof LOAN_TYPES)[number];

export const LOAN_TYPE_LABELS: Record<LoanType, string> = {
    STANDARD: "สินเชื่อทั่วไป (Standard Loan)",
    PAY_LATER: "ผ่อนสินค้า (Pay Later)",
};
