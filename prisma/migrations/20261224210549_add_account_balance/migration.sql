-- CreateTable
CREATE TABLE "AccountBalance" (
    "accountId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "balance" DECIMAL(14,2) NOT NULL,
    "type" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "ownerId" TEXT,

    CONSTRAINT "AccountBalance_pkey" PRIMARY KEY ("accountId","date")
);

-- CreateIndex
CREATE INDEX "AccountBalance_householdId_date_idx" ON "AccountBalance"("householdId", "date");

-- AddForeignKey
ALTER TABLE "AccountBalance" ADD CONSTRAINT "AccountBalance_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountBalance" ADD CONSTRAINT "AccountBalance_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
