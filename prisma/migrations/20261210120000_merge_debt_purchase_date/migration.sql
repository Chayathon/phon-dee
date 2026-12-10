-- Pay Later debts start interest on the purchase date, so the purchase date
-- moves into "interestStartDate" before its own column is dropped.
UPDATE "Debt"
SET "interestStartDate" = "purchaseDate"
WHERE "purchaseDate" IS NOT NULL;

-- AlterTable
ALTER TABLE "Debt" DROP COLUMN "purchaseDate";
