-- CreateEnum
CREATE TYPE "DebtStatus" AS ENUM ('ACTIVE', 'PAID');

-- AlterTable
ALTER TABLE "Debt" ADD COLUMN     "status" "DebtStatus" NOT NULL DEFAULT 'ACTIVE';

-- Backfill: a debt whose installments are all paid is already paid off.
UPDATE "Debt" d
SET "status" = 'PAID'
WHERE EXISTS (SELECT 1 FROM "Installment" i WHERE i."debtId" = d."id")
  AND NOT EXISTS (
    SELECT 1 FROM "Installment" i WHERE i."debtId" = d."id" AND i."paid" = false
  );
