import { prisma } from '@/lib/prisma'
import { subscriptionsLine, type Expected } from '@/lib/budget'
import { addMonths, currentMonth, isoDay, monthOf, monthOrdinal, monthRange, utcToday, type MonthSel } from '@/lib/date'
import { expectedIn, firstWord, trackSubscriptions, type SubscriptionData } from '@/lib/subscriptions'
import { membersOf } from './household'

const CHARGE_MONTHS = 14

export async function subscriptionData(householdId: string): Promise<SubscriptionData> {
  const [members, rows] = await Promise.all([
    membersOf(householdId),
    prisma.subscription.findMany({ where: { householdId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] }),
  ])
  const starts = [...new Set(rows.flatMap((r) => r.names.map(firstWord)))].filter((word) => word != null)
  const charges =
    starts.length === 0
      ? []
      : await prisma.transaction.findMany({
          where: {
            householdId,
            date: { gte: monthRange(addMonths(currentMonth(), -CHARGE_MONTHS)).gte },
            OR: starts.map((word) => ({ merchant: { contains: word, mode: 'insensitive' as const } })),
          },
          orderBy: [{ date: 'asc' }, { id: 'asc' }],
          select: { id: true, merchant: true, date: true, amount: true, refund: true, originalAmount: true, ownerId: true },
        })

  return {
    subscriptions: rows.map(({ id, name, type, price, yearly, nextDate, billDay, partnerPercent, names, unseen, cancelledOn, since, inBudget, ownerId }) => ({
      id,
      name,
      type,
      price: price?.toNumber() ?? null,
      yearly,
      nextDate: isoDay(nextDate),
      billDay,
      partnerPercent,
      names,
      unseen,
      cancelledOn: cancelledOn && isoDay(cancelledOn),
      since: isoDay(since),
      inBudget,
      ownerId,
      payerId: ownerId ?? members[0]!.id,
    })),
    charges: charges.map(({ id, merchant, date, amount, refund, originalAmount, ownerId }) => ({
      id,
      merchant,
      day: isoDay(date),
      amount: (originalAmount ?? amount.plus(refund)).toNumber(),
      ownerId,
    })),
  }
}

type Line = Parameters<typeof subscriptionsLine>[0][number]

export async function followingLine<T extends Line>(householdId: string, nodes: readonly T[]): Promise<T | undefined> {
  const line = subscriptionsLine(nodes)
  return line && (await prisma.subscription.count({ where: { householdId } })) > 0 ? line : undefined
}

export async function expectedOn(
  householdId: string,
  nodes: readonly Line[],
  { ownerId, ...month }: MonthSel & { ownerId: string }
): Promise<{ id: string; expected: Expected } | null> {
  const now = isoDay(utcToday())
  if (monthOrdinal(month) < monthOrdinal(monthOf(now))) return null
  const line = await followingLine(householdId, nodes)
  return line ? { id: line.id, expected: expectedIn(trackSubscriptions(await subscriptionData(householdId), now), ownerId, month) } : null
}

export async function saveExpected(householdId: string): Promise<void> {
  const nodes = await prisma.budgetNode.findMany({
    where: { householdId },
    orderBy: { position: 'asc' },
    select: { id: true, label: true, parentId: true, isSavings: true, ownerId: true },
  })
  const lines = [...Map.groupBy(nodes, (n) => n.ownerId).values()].map(subscriptionsLine).filter((n) => n != null)
  if (lines.length === 0) return
  const now = isoDay(utcToday())
  const { year, month } = monthOf(now)
  const list = trackSubscriptions(await subscriptionData(householdId), now)
  await prisma.$transaction(
    lines.map(({ id: nodeId, ownerId }) => {
      const expected = expectedIn(list, ownerId, { year, month }).total
      return prisma.budgetNodeMonth.upsert({
        where: { nodeId_year_month: { nodeId, year, month } },
        create: { nodeId, year, month, expected },
        update: { expected },
      })
    })
  )
}
