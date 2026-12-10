import type { z } from "zod";

import type { payLaterSchema } from "@/app/(main)/manage/debtors/lib/debtor.schemas";
import type { Frequency, LoanType } from "@/app/actions/loans/loan.types";
import type { DebtStatus } from "@/lib/constants/debt";

export type UserOption = {
    id: string;
    name: string | null;
    picture: string | null;
};

export type DebtorInstallment = {
    id: string;
    no: number;
    amount: number;
    principal: number;
    dueDate: string;
    paid: boolean;
    overdue: boolean;
};

export type DebtorItem = {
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
    interestStartDate: string;
    overdueCount: number;
    nextDue: { dueDate: string } | null;
    paidAmount: number;
    remaining: number;
    outstandingPrincipal: number;
    schedule: DebtorInstallment[];
    product: DebtorProduct | null;
};

export type DebtorProduct = {
    name: string;
    url: string | null;
    imageUrl: string | null;
    purchaseDate: string;
};

export type DebtorFields = {
    amount: number;
    installments: number;
    firstDueDate: string;
    interestStartDate: string;
    roundUp: boolean;
};

export type ParseResult =
    | { ok: true; data: DebtorFields }
    | {
          ok: false;
          error: string;
          fieldErrors: Partial<Record<keyof DebtorFields, string[]>>;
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
