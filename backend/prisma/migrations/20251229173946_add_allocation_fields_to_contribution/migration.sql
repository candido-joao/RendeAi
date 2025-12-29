-- AlterTable
ALTER TABLE "contributions" ADD COLUMN     "fixedIncomeAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "fundsAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "stocksAmount" DECIMAL(12,2) NOT NULL DEFAULT 0;
