-- AlterTable
ALTER TABLE "goals" ADD COLUMN     "achieved" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "achievedAt" TIMESTAMP(3);
