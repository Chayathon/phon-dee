import type { LoanFields } from "@/app/(main)/manage/loans/lib/loan.schemas";
import type { Frequency, InterestMethod, LoanType } from "@/lib/constants/loan";

export type { Frequency, InterestMethod, LoanFields, LoanType };

export type LoanItem = {
    id: string;
    name: string;
    type: LoanType;
    imageUrl: string | null;
    minAmount: number;
    maxAmount: number;
    availableAmount: number;
    frequency: Frequency;
    interestMethod: InterestMethod;
    interestRate: number;
    installments: number[];
    active: boolean;
    openDebtCount: number;
};

export type ParseResult =
    | { ok: true; data: LoanFields }
    | {
          ok: false;
          error: string;
          fieldErrors: Partial<Record<keyof LoanFields, string[]>>;
      };
