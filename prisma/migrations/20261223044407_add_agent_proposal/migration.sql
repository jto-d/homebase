-- AlterTable
ALTER TABLE "User" ADD COLUMN     "agentRanAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "AgentProposal" (
    "transactionId" TEXT NOT NULL,
    "partnerPercent" INTEGER,
    "reason" TEXT,
    "options" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentProposal_pkey" PRIMARY KEY ("transactionId")
);

-- AddForeignKey
ALTER TABLE "AgentProposal" ADD CONSTRAINT "AgentProposal_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

