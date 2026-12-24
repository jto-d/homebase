-- CreateTable
CREATE TABLE "ManualAccount" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "balance" DECIMAL(14,2) NOT NULL,
    "balanceAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "householdId" TEXT NOT NULL,
    "ownerId" TEXT,

    CONSTRAINT "ManualAccount_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ManualAccount_householdId_idx" ON "ManualAccount"("householdId");

-- AddForeignKey
ALTER TABLE "ManualAccount" ADD CONSTRAINT "ManualAccount_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManualAccount" ADD CONSTRAINT "ManualAccount_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

