import type { Settlement } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { toCents } from '@/lib/budget'
import { isoDay, monthRange, parseDateOnly, type MonthSel } from '@/lib/date'
import { UserFacingError } from '@/lib/errors'
import { assertMember } from './household'
import { requireHousehold } from './session'

function balance(netCents: number, aId: string, bId: string) {
  if (netCents === 0) return { debtorUserId: null, creditorUserId: null, amount: 0 }
  return netCents > 0
    ? { debtorUserId: bId, creditorUserId: aId, amount: netCents / 100 }
    : { debtorUserId: aId, creditorUserId: bId, amount: -netCents / 100 }
}

function settlementData({ id, fromUserId, toUserId, amount, date, note }: Settlement) {
  return { id, fromUserId, toUserId, amount: amount.toNumber(), date: isoDay(date), note }
}

export async function splitMonth(householdId: string, { year, month }: MonthSel) {
  const empty = { outstanding: balance(0, '', ''), monthNet: balance(0, '', ''), items: [], settlements: [] }

  const members = await prisma.user.findMany({
    where: { householdId },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  })
  if (members.length < 2) return empty
  const [a, b] = members as [{ id: string }, { id: string }]

  const crossOwed = (payerId: string, debtorId: string) =>
    prisma.transactionSplit.aggregate({
      _sum: { amount: true },
      where: { transaction: { householdId, ownerId: payerId }, budget: { ownerId: debtorId } },
    })
  const paidBy = (fromUserId: string) =>
    prisma.settlement.aggregate({ _sum: { amount: true }, where: { householdId, fromUserId } })

  const [bOwesA, aOwesB, aPaid, bPaid, monthSplits, monthSettlements] = await Promise.all([
    crossOwed(a.id, b.id),
    crossOwed(b.id, a.id),
    paidBy(a.id),
    paidBy(b.id),
    prisma.transactionSplit.findMany({
      where: {
        transaction: { householdId, date: monthRange({ year, month }) },
        OR: [
          { transaction: { ownerId: a.id }, budget: { ownerId: b.id } },
          { transaction: { ownerId: b.id }, budget: { ownerId: a.id } },
        ],
      },
      select: {
        amount: true,
        budget: { select: { ownerId: true } },
        transaction: { select: { id: true, merchant: true, date: true, ownerId: true, amount: true } },
      },
      orderBy: [
        { transaction: { date: 'desc' } },
        { transaction: { createdAt: 'desc' } },
        { transactionId: 'desc' },
      ],
    }),
    prisma.settlement.findMany({
      where: { householdId, date: monthRange({ year, month }) },
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
    }),
  ])

  const netCents =
    toCents(bOwesA._sum.amount?.toNumber() ?? 0) -
    toCents(aOwesB._sum.amount?.toNumber() ?? 0) +
    toCents(aPaid._sum.amount?.toNumber() ?? 0) -
    toCents(bPaid._sum.amount?.toNumber() ?? 0)

  const monthCents = monthSplits.reduce((sum, s) => {
    const payerId = s.transaction.ownerId!
    const cents = toCents(s.amount.toNumber())
    return sum + (payerId === a.id ? cents : -cents)
  }, 0)

  return {
    outstanding: balance(netCents, a.id, b.id),
    monthNet: balance(monthCents, a.id, b.id),
    items: monthSplits.map((s) => ({
      transactionId: s.transaction.id,
      merchant: s.transaction.merchant,
      date: s.transaction.date.toISOString(),
      payerUserId: s.transaction.ownerId!,
      debtorUserId: s.budget.ownerId,
      amount: s.transaction.amount.toNumber(),
      owed: s.amount.toNumber(),
    })),
    settlements: monthSettlements.map(settlementData),
  }
}

export type SplitMonth = Awaited<ReturnType<typeof splitMonth>>

export async function getSplitMonth(sel: MonthSel) {
  return splitMonth((await requireHousehold()).householdId, sel)
}

export async function createSettlement(
  householdId: string,
  { fromUserId, toUserId, amount, date, note }: {
    fromUserId: string
    toUserId: string
    amount: number
    date: string
    note?: string | null
  }
) {
  if (amount <= 0) throw new UserFacingError('Amount must be more than $0')
  if (fromUserId === toUserId) throw new UserFacingError('That is the same person')
  await assertMember(householdId, fromUserId)
  await assertMember(householdId, toUserId)

  return settlementData(
    await prisma.settlement.create({
      data: { householdId, fromUserId, toUserId, amount, date: parseDateOnly(date), note: note?.trim() || null },
    })
  )
}

export async function deleteSettlement(householdId: string, { id }: { id: string }): Promise<void> {
  const { count } = await prisma.settlement.deleteMany({ where: { id, householdId } })
  if (count === 0) throw new UserFacingError('Settlement not found')
}
