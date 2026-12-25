import type { Prisma } from '@prisma/client'
import { ACCOUNT_TYPE_NAMES } from '@/lib/accountTypes'
import { isoDay, utcToday } from '@/lib/date'
import type { BalanceHistory } from '@/lib/netWorth'
import { prisma } from '@/lib/prisma'
import { requireHousehold } from './session'

export const COUNTED_BANK_TYPES = ['depository', 'investment', 'credit']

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

export async function getBalanceHistory(): Promise<BalanceHistory> {
  const { householdId } = await requireHousehold()
  const rows = await prisma.accountBalance.findMany({
    where: { householdId, type: { in: [...COUNTED_BANK_TYPES, ...ACCOUNT_TYPE_NAMES] } },
    orderBy: { date: 'asc' },
    select: { accountId: true, ownerId: true, date: true, balance: true },
  })
  const days = [...new Set(rows.map((r) => isoDay(r.date)))]
  const at = new Map(days.map((day, i) => [day, i]))
  const accounts = [...Map.groupBy(rows, (r) => `${r.accountId}:${r.ownerId}`).values()].map((list) => {
    const balances: (number | null)[] = days.map(() => null)
    for (const r of list) balances[at.get(isoDay(r.date))!] = r.balance.toNumber()
    return { id: list[0]!.accountId, ownerId: list[0]!.ownerId, balances }
  })
  return { days, accounts }
}
