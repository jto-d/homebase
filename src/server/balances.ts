import type { Prisma } from '@prisma/client'
import { utcToday } from '@/lib/date'

export async function saveBalances(tx: Prisma.TransactionClient, householdId: string): Promise<void> {
  const date = utcToday()
  await tx.accountBalance.deleteMany({ where: { householdId, date } })
  await tx.$executeRaw`
    INSERT INTO "AccountBalance" ("accountId", "date", "balance", "type", "householdId", "ownerId")
    SELECT a."id", ${date}::date, a."balance", a."type", i."householdId", i."ownerId"
    FROM "PlaidAccount" a JOIN "PlaidItem" i ON i."id" = a."itemId"
    WHERE i."householdId" = ${householdId} AND a."balance" IS NOT NULL
    UNION ALL
    SELECT m."id", ${date}::date, m."balance", m."type", m."householdId", m."ownerId"
    FROM "ManualAccount" m
    WHERE m."householdId" = ${householdId}
    ON CONFLICT ("accountId", "date") DO UPDATE
    SET "balance" = EXCLUDED."balance", "type" = EXCLUDED."type", "ownerId" = EXCLUDED."ownerId"
  `
}
