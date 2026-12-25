import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { roundCents, scaleSplits, sumMoney, toCents } from '@/lib/budget'
import { addDays, isoDay, parseDateOnly, utcToday } from '@/lib/date'
import { UserFacingError } from '@/lib/errors'
import { lockCharges, TRANSACTION_ORDER } from './transactions'

const MATCH_DAYS = 180
const OFFER_DAYS = 90
const MAX_OPTIONS = 5
const SHORTEST_NAME = 4

const REFUND_SELECT = {
  id: true,
  amount: true,
  refund: true,
  refundSince: true,
  splits: { select: { id: true, budgetId: true, amount: true, refunded: true } },
  refunds: { select: { amount: true } },
} satisfies Prisma.TransactionSelect

type RefundedCharge = Prisma.TransactionGetPayload<{ select: typeof REFUND_SELECT }>

export interface RefundChange {
  id: string
  refund: number
  since: string | null
  from: number
}

const billOf = (c: Pick<RefundedCharge, 'amount' | 'refund'>) => c.amount.plus(c.refund).toNumber()
const receivedOf = (c: Pick<RefundedCharge, 'refunds'>) => sumMoney(c.refunds, (r) => r.amount.toNumber())

async function setRefund(tx: Prisma.TransactionClient, charge: RefundedCharge, refund: number, since: Date | null): Promise<RefundChange> {
  const bill = billOf(charge)
  const amount = roundCents(bill - refund)
  const full = charge.splits.map((s) => ({ budgetId: s.budgetId, amount: s.amount.plus(s.refunded).toNumber() }))
  const exact = toCents(sumMoney(full, (s) => s.amount)) === toCents(bill)
  const shares = exact
    ? full
    : scaleSplits(charge.amount.toNumber(), bill, charge.splits.map((s) => ({ budgetId: s.budgetId, amount: s.amount.toNumber() })))
  const left = scaleSplits(bill, amount, shares)

  for (const [i, { id }] of charge.splits.entries()) {
    await tx.transactionSplit.update({
      where: { id },
      data: { amount: left[i]!.amount, refunded: roundCents(shares[i]!.amount - left[i]!.amount) },
    })
  }
  await tx.transaction.update({ where: { id: charge.id }, data: { amount, refund, refundSince: since } })
  return {
    id: charge.id,
    refund: charge.refund.toNumber(),
    since: charge.refundSince && isoDay(charge.refundSince),
    from: refund,
  }
}

async function changeRefund<T>(
  householdId: string,
  id: string,
  change: (tx: Prisma.TransactionClient, charge: RefundedCharge) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await lockCharges(tx, householdId, [id])
    const charge = await tx.transaction.findFirst({ where: { id, householdId }, select: REFUND_SELECT })
    if (!charge) throw new UserFacingError('Charge not found')
    return change(tx, charge)
  })
}

export async function expectRefund(householdId: string, { id, amount }: { id: string; amount: number }): Promise<RefundChange> {
  return changeRefund(householdId, id, async (tx, charge) => {
    const expected = roundCents(amount)
    if (expected <= 0) throw new UserFacingError('Amount must be more than $0')
    if (charge.amount.lt(expected)) throw new UserFacingError('A refund can’t be more than the charge')
    return setRefund(tx, charge, charge.refund.plus(expected).toNumber(), utcToday())
  })
}

export async function finishRefund(householdId: string, { id, arrived }: { id: string; arrived: boolean }): Promise<RefundChange> {
  return changeRefund(householdId, id, async (tx, charge) =>
    setRefund(tx, charge, arrived ? charge.refund.toNumber() : receivedOf(charge), null)
  )
}

export async function keepWaiting(householdId: string, { id }: { id: string }): Promise<RefundChange> {
  return changeRefund(householdId, id, async (tx, charge) => setRefund(tx, charge, charge.refund.toNumber(), utcToday()))
}

export async function removeRefund(householdId: string, { id }: { id: string }): Promise<void> {
  await changeRefund(householdId, id, async (tx, charge) => {
    await tx.refund.updateMany({ where: { chargeId: id }, data: { chargeId: null } })
    await setRefund(tx, charge, 0, null)
  })
}

export async function applyRefund(
  householdId: string,
  { id, chargeId }: { id: string; chargeId: string }
): Promise<RefundChange> {
  return changeRefund(householdId, chargeId, async (tx, charge) => {
    const { count } = await tx.refund.updateMany({ where: { id, householdId, chargeId: null }, data: { chargeId, ignored: false } })
    if (count === 0) throw new UserFacingError('That refund was already applied')
    const { amount } = await tx.refund.findUniqueOrThrow({ where: { id }, select: { amount: true } })
    const received = roundCents(receivedOf(charge) + amount.toNumber())
    if (toCents(received) > toCents(billOf(charge))) throw new UserFacingError('That refund is more than what is left of the charge')
    const refund = Math.max(charge.refund.toNumber(), received)
    return setRefund(tx, charge, refund, toCents(received) < toCents(refund) ? charge.refundSince : null)
  })
}

export async function ignoreRefund(householdId: string, { id, ignored }: { id: string; ignored: boolean }): Promise<void> {
  const { count } = await prisma.refund.updateMany({ where: { id, householdId, chargeId: null }, data: { ignored } })
  if (count === 0) throw new UserFacingError('That refund was already applied')
}

export async function undoRefund(
  householdId: string,
  { id, refund, since, from, refundId }: RefundChange & { refundId?: string }
): Promise<void> {
  await changeRefund(householdId, id, async (tx, charge) => {
    if (!charge.refund.equals(from)) throw new UserFacingError('This refund changed since, so undo skipped it')
    if (refundId) await tx.refund.updateMany({ where: { id: refundId, chargeId: id }, data: { chargeId: null } })
    const received = await tx.refund.aggregate({ _sum: { amount: true }, where: { chargeId: id } })
    if (refund < (received._sum.amount?.toNumber() ?? 0) || refund > billOf(charge)) {
      throw new UserFacingError('This refund changed since, so undo skipped it')
    }
    await setRefund(tx, charge, refund, since == null ? null : parseDateOnly(since))
  })
}

export async function reopenRefunded(tx: Prisma.TransactionClient, householdId: string, which: Prisma.RefundWhereInput): Promise<void> {
  const applied = await tx.refund.findMany({
    where: { AND: [{ householdId, chargeId: { not: null } }, which] },
    select: { id: true, chargeId: true },
  })
  if (applied.length === 0) return
  await tx.refund.updateMany({ where: { id: { in: applied.map((r) => r.id) } }, data: { chargeId: null } })
  await tx.transaction.updateMany({ where: { id: { in: applied.map((r) => r.chargeId!) } }, data: { refundSince: utcToday() } })
}

function sameMerchant(a: string, b: string): boolean {
  const [short, long] = [a, b]
    .map((name) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))
    .sort((x, y) => x.length - y.length)
  return short === long || (short!.length >= SHORTEST_NAME && long!.includes(short!))
}

const CHARGE_SELECT = {
  id: true,
  merchant: true,
  date: true,
  ownerId: true,
  amount: true,
  refund: true,
  refundSince: true,
  shared: true,
  splits: { select: { id: true } },
  refunds: { select: { amount: true } },
} satisfies Prisma.TransactionSelect

const describe = (paired: boolean) => (charge: Prisma.TransactionGetPayload<{ select: typeof CHARGE_SELECT }>) => {
  const bill = billOf(charge)
  const received = receivedOf(charge)
  return {
    id: charge.id,
    merchant: charge.merchant,
    date: isoDay(charge.date),
    ownerId: charge.ownerId,
    bill,
    room: roundCents(bill - received),
    expected: charge.refundSince ? roundCents(charge.refund.toNumber() - received) : 0,
    since: charge.refundSince && isoDay(charge.refundSince),
    filed: charge.splits.length > 0 && (!paired || charge.shared != null),
  }
}

type MatchCharge = ReturnType<ReturnType<typeof describe>>

function matchesFor(refund: { merchant: string; day: string; amount: number; ownerId: string | null }, charges: readonly MatchCharge[]) {
  const cents = toCents(refund.amount)
  const awaited = (c: MatchCharge) => toCents(c.expected) === cents
  const options = charges.filter(
    (c) =>
      c.ownerId === refund.ownerId &&
      c.date <= refund.day &&
      c.date >= addDays(refund.day, -MATCH_DAYS) &&
      toCents(c.room) >= cents &&
      (awaited(c) || sameMerchant(c.merchant, refund.merchant))
  )
  const tests = [
    (c: MatchCharge) => awaited(c) && sameMerchant(c.merchant, refund.merchant),
    awaited,
    (c: MatchCharge) => c.expected > 0,
    (c: MatchCharge) => toCents(c.room) === cents,
    () => true,
  ]
  const tier = (c: MatchCharge) => tests.findIndex((test) => test(c))
  const ranked = options.toSorted((a, b) => tier(a) - tier(b))
  return {
    sure: ranked.length === 1 || (ranked.length > 1 && tier(ranked[0]!) < tier(ranked[1]!)),
    options: ranked.slice(0, MAX_OPTIONS),
  }
}

export async function refundDesk(householdId: string, paired: boolean) {
  const from = addDays(isoDay(utcToday()), -OFFER_DAYS)
  const [refunds, awaiting] = await Promise.all([
    prisma.refund.findMany({
      where: { householdId, chargeId: null, ignored: false, date: { gte: parseDateOnly(from) } },
      orderBy: [{ date: 'asc' }, { id: 'asc' }],
    }),
    prisma.transaction.findMany({
      where: { householdId, refundSince: { not: null } },
      orderBy: TRANSACTION_ORDER,
      select: CHARGE_SELECT,
    }),
  ])
  const charges =
    refunds.length === 0
      ? []
      : await prisma.transaction.findMany({
          where: { householdId, date: { gte: parseDateOnly(addDays(from, -MATCH_DAYS)) } },
          orderBy: TRANSACTION_ORDER,
          select: CHARGE_SELECT,
        })
  const described = charges.map(describe(paired))

  return {
    arrived: refunds.flatMap(({ id, merchant, date, amount, ownerId }) => {
      const refund = { id, merchant, day: isoDay(date), amount: amount.toNumber(), ownerId }
      const match = matchesFor(refund, described)
      return match.options.length === 0 ? [] : [{ ...refund, ...match }]
    }),
    waiting: awaiting.map(describe(paired)),
  }
}

export type RefundDesk = Awaited<ReturnType<typeof refundDesk>>
export type ArrivedRefund = RefundDesk['arrived'][number]
export type ExpectedRefund = RefundDesk['waiting'][number]
