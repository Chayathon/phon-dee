-- Hand-written to preserve data: `prisma migrate diff` would DROP and re-add the
-- enum columns (resetting every role to USER) and add NOT NULL "updatedAt"
-- without a default (fails on non-empty tables).
-- The enum casts fail loudly if any row holds a value outside the enum.

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');
CREATE TYPE "Frequency" AS ENUM ('WEEKLY', 'BIWEEKLY', 'MONTHLY');
CREATE TYPE "InterestMethod" AS ENUM ('EFFECTIVE', 'FLAT');
CREATE TYPE "LoanApplicationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- User
ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "role" SET DATA TYPE "Role" USING ("role"::"Role");
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'USER';
ALTER TABLE "User" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "User" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- Loan
ALTER TABLE "Loan"
    ALTER COLUMN "minAmount" SET DATA TYPE DECIMAL(12,2) USING ROUND("minAmount"::numeric, 2),
    ALTER COLUMN "maxAmount" SET DATA TYPE DECIMAL(12,2) USING ROUND("maxAmount"::numeric, 2),
    ALTER COLUMN "availableAmount" SET DATA TYPE DECIMAL(12,2) USING ROUND("availableAmount"::numeric, 2);
ALTER TABLE "Loan" ALTER COLUMN "frequency" DROP DEFAULT;
ALTER TABLE "Loan" ALTER COLUMN "frequency" SET DATA TYPE "Frequency" USING ("frequency"::"Frequency");
ALTER TABLE "Loan" ALTER COLUMN "frequency" SET DEFAULT 'MONTHLY';
ALTER TABLE "Loan" ALTER COLUMN "interestMethod" DROP DEFAULT;
ALTER TABLE "Loan" ALTER COLUMN "interestMethod" SET DATA TYPE "InterestMethod" USING ("interestMethod"::"InterestMethod");
ALTER TABLE "Loan" ALTER COLUMN "interestMethod" SET DEFAULT 'EFFECTIVE';
ALTER TABLE "Loan" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Loan" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- Debt
ALTER TABLE "Debt" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2) USING ROUND("amount"::numeric, 2);
ALTER TABLE "Debt" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Debt" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- Installment (historic paid rows keep paidAt NULL: the real date is unknown)
ALTER TABLE "Installment"
    ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2) USING ROUND("amount"::numeric, 2),
    ALTER COLUMN "principal" SET DATA TYPE DECIMAL(12,2) USING ROUND("principal"::numeric, 2);
ALTER TABLE "Installment" ADD COLUMN "paidAt" TIMESTAMP(3);
ALTER TABLE "Installment" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Installment" ALTER COLUMN "updatedAt" DROP DEFAULT;

DROP INDEX "Installment_debtId_idx";
CREATE INDEX "Installment_debtId_paid_idx" ON "Installment"("debtId", "paid");
CREATE INDEX "Installment_dueDate_idx" ON "Installment"("dueDate");

-- LoanApplication
ALTER TABLE "LoanApplication" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2) USING ROUND("amount"::numeric, 2);
ALTER TABLE "LoanApplication" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "LoanApplication" ALTER COLUMN "status" SET DATA TYPE "LoanApplicationStatus" USING ("status"::"LoanApplicationStatus");
ALTER TABLE "LoanApplication" ALTER COLUMN "status" SET DEFAULT 'PENDING';
ALTER TABLE "LoanApplication" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "LoanApplication" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- Setting
ALTER TABLE "Setting" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Setting" ALTER COLUMN "updatedAt" DROP DEFAULT;
