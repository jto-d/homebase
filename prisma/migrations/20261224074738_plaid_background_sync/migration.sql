-- AlterTable
ALTER TABLE "PlaidAccount" ADD COLUMN     "balance" DECIMAL(14,2),
ADD COLUMN     "holdings" JSONB;

-- AlterTable
ALTER TABLE "PlaidItem" ADD COLUMN     "nextSyncAt" TIMESTAMP(3),
ADD COLUMN     "syncError" TEXT;
