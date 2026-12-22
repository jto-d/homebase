/**
 * Who owes who between the two members, and the paybacks that settle it.
 *
 * Functions taking `householdId` do no auth of their own — see src/server/budget.ts.
 */
import type { Settlement } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { monthRange, parseDateOnly, toCents, type MonthSel } from '@/lib/budget'
import { UserFacingError } from '@/lib/errors'
import { assertMember } from './household'
import { requireHousehold } from './session'

/** amount ≥ 0, with a direction — or no direction at all, at exactly zero. */
function balance(netCents: number, aId: string, bId: string) {
  if (netCents === 0) return { debtorUserId: null, creditorUserId: null, amount: 0 }
  // Positive netCents = b owes a (see callers).
  return netCents > 0
    ? { debtorUserId: bId, creditorUserId: aId, amount: netCents / 100 }
    : { debtorUserId: aId, creditorUserId: bId, amount: -netCents / 100 }
}

/** A settlement as a client sees it: plain values, no Decimal or Date. */
function settlementData({ id, fromUserId, toUserId, amount, date, note }: Settlement) {
  return { id, fromUserId, toUserId, amount: amount.toNumber(), date: date.toISOString(), note }
}

/**
 * Who owes who, derived entirely from `TransactionSplit` (cross-owed shares)
 * and `Settlement` (paybacks) — there is no other source of truth here.
 *
 * `outstanding` nets every split and settlement ever recorded; `items` /
 * `monthNet` are scoped to the requested month, same shape as `transactions`.
 */
export async function splitMonth(householdId: string, { year, month }: MonthSel) {
  const empty = { outstanding: balance(0, '', ''), monthNet: balance(0, '', ''), items: [], settlements: [] }

  const members = await prisma.user.findMany({
    where: { householdId },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  })
  // A solo household can't owe itself — nothing to derive a direction from.
  if (members.length < 2) return empty
  const [a, b] = members as [{ id: string }, { id: string }]

  // What b owes a, and what a owes b: every split whose payer and budget
  // owner differ. A joint-paid transaction (ownerId null) never matches
  // either side, so it's excluded by construction, not a filter.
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
      // Tiebreak on transactionId (unique — one cross-owed split per
      // transaction reaches this query) so a same-day pair doesn't reorder
      // itself the way an untied sort would. See TRANSACTION_ORDER.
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

  // Net in integer cents throughout — never float subtraction on money.
  // b owes a: (what b owes a) − (what a owes b) + (what a paid b, which
  // raises what b now owes a) − (what b paid a, which pays that down) —
  // spelled out below rather than folded into one expression, since each
  // term settles a different leg.
  const netCents =
    toCents(bOwesA._sum.amount?.toNumber() ?? 0) -
    toCents(aOwesB._sum.amount?.toNumber() ?? 0) +
    toCents(aPaid._sum.amount?.toNumber() ?? 0) -
    toCents(bPaid._sum.amount?.toNumber() ?? 0)

  const monthCents = monthSplits.reduce((sum, s) => {
    const payerId = s.transaction.ownerId!
    const debtorId = s.budget.ownerId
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
      // The full transaction total, not the cross-owed split share — that's what reads as "the bill".
      amount: s.transaction.amount.toNumber(),
      owed: s.amount.toNumber(),
    })),
    settlements: monthSettlements.map(settlementData),
  }
}

export type SplitMonth = Awaited<ReturnType<typeof splitMonth>>

/** `splitMonth` for the viewer's household, gated. */
export async function getSplitMonth(sel: MonthSel) {
  return splitMonth((await requireHousehold()).householdId, sel)
}

/** Record a real payback. Pays down the running balance; not tied to any transaction. */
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
