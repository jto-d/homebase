-- CreateTable
CREATE TABLE "PurchaseNote" (
    "id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "candidateIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ruledOutIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "householdId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,

    CONSTRAINT "PurchaseNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PurchaseNote_householdId_idx" ON "PurchaseNote"("householdId");

-- AddForeignKey
ALTER TABLE "PurchaseNote" ADD CONSTRAINT "PurchaseNote_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseNote" ADD CONSTRAINT "PurchaseNote_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
