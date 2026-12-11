import type { z } from "zod";

import type { payLaterSchema } from "@/app/(main)/manage/debts/lib/debt.schemas";
import type { Frequency, LoanType } from "@/app/actions/loans/loan.types";
import type { DebtStatus } from "@/lib/constants/debt";

export type UserOption = {
    id: string;
    name: string | null;
    picture: string | null;
};

export type DebtInstallment = {
    id: string;
    no: number;
    amount: number;
    principal: number;
    dueDate: string;
    paid: boolean;
    overdue: boolean;
};

export type DebtItem = {
    id: string;
    status: DebtStatus;
    userId: string;
    userName: string | null;
    userPicture: string | null;
    loanId: string;
    loanName: string;
    loanType: LoanType;
    frequency: Frequency;
    amount: number;
    installments: number;
    payment: number;
    paidCount: number;
    firstDueDate: string;
    disbursementDate: string;
    overdueCount: number;
    nextDue: { dueDate: string } | null;
    paidAmount: number;
    remaining: number;
    outstandingPrincipal: number;
    schedule: DebtInstallment[];
    product: DebtProduct | null;
};

export type DebtProduct = {
    name: string;
    url: string | null;
    imageUrl: string | null;
    purchaseDate: string;
};

export type DebtFields = {
    amount: number;
    installments: number;
    firstDueDate: string;
    disbursementDate: string;
    roundUp: boolean;
};

export type ParseResult =
    | { ok: true; data: DebtFields }
    | {
          ok: false;
          error: string;
          fieldErrors: Partial<Record<keyof DebtFields, string[]>>;
      };

export type PayLaterFields = z.output<ReturnType<typeof payLaterSchema>>;

export type PayLaterParseResult =
    | { ok: true; data: PayLaterFields }
    | {
          ok: false;
          error: string;
          fieldErrors: Partial<Record<keyof PayLaterFields, string[]>>;
      };

export type BulkRemindResult =
    | {
          ok: true;
          sentUsers: number;
          sentItems: number;
          sentTotal: number;
          failed: { name: string; error: string }[];
      }
    | { ok: false; error: string };
