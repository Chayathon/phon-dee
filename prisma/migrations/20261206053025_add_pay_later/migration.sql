-- CreateEnum
CREATE TYPE "LoanType" AS ENUM ('STANDARD', 'PAY_LATER');

-- AlterTable
ALTER TABLE "Debt" ADD COLUMN     "productImageUrl" TEXT,
ADD COLUMN     "productName" TEXT,
ADD COLUMN     "productUrl" TEXT,
ADD COLUMN     "purchaseDate" DATE;

-- AlterTable
ALTER TABLE "Loan" ADD COLUMN     "type" "LoanType" NOT NULL DEFAULT 'STANDARD';
