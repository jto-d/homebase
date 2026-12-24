-- AlterTable
ALTER TABLE "CreditCard" ADD COLUMN     "plaidAccountId" TEXT;

-- AlterTable
ALTER TABLE "Perk" ADD COLUMN     "catalogKey" TEXT,
ADD COLUMN     "enrolledAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "PerkCredit" ADD COLUMN     "createdByUserId" TEXT,
ADD COLUMN     "viaAgent" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "PointsProgram" ADD COLUMN     "balanceAt" TIMESTAMP(3),
ADD COLUMN     "catalogKey" TEXT;

-- AlterTable
ALTER TABLE "PointsRedemption" ADD COLUMN     "cashPrice" DECIMAL(10,2);

-- CreateIndex
CREATE UNIQUE INDEX "CreditCard_plaidAccountId_key" ON "CreditCard"("plaidAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Perk_creditCardId_catalogKey_key" ON "Perk"("creditCardId", "catalogKey");

-- AddForeignKey
ALTER TABLE "CreditCard" ADD CONSTRAINT "CreditCard_plaidAccountId_fkey" FOREIGN KEY ("plaidAccountId") REFERENCES "PlaidAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerkCredit" ADD CONSTRAINT "PerkCredit_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
