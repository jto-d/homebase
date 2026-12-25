import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import {
  replaceSplits,
  scaleSplits,
  shareCents,
  splitsFit,
  sumMoney,
  toCents,
  type BudgetLeaf,
  type SplitInput,
} from '@/lib/budget'
import { isoDay, monthRange, parseDateOnly, type MonthSel } from '@/lib/date'
import { publicMessage, UserFacingError } from '@/lib/errors'
import { fmtMoney } from '@/lib/format'
import { fileableLeaves, filedWhere, spendingLines } from './budget'
import { assertMember } from './household'
import { requireHousehold, type Viewer } from './session'

export const TRANSACTION_ORDER: Prisma.TransactionOrderByWithRelationInput[] = [
  { date: 'desc' },
  { createdAt: 'desc' },
  { id: 'desc' },
]

export const FILING_SELECT = {
  amount: true,
  ownerId: true,
  shared: true,
  splits: { select: { budgetId: true, amount: true, budget: { select: { ownerId: true, label: true } } } },
} satisfies Prisma.TransactionSelect

const LOCKED_SELECT = { ...FILING_SELECT, merchant: true, originalAmount: true, refund: true } satisfies Prisma.TransactionSelect

type LockedCharge = Prisma.TransactionGetPayload<{ select: typeof LOCKED_SELECT }>

export function filingOf(
  txn: Prisma.TransactionGetPayload<{ select: typeof FILING_SELECT }>,
  viewerId: string,
  leaves: readonly BudgetLeaf[]
): { category: string | null; partnerAmount: number | null } {
  const payerId = txn.ownerId ?? viewerId
  const paths = txn.splits.map((s) => leaves.find((l) => l.id === s.budgetId)?.path ?? s.budget.label)
  return {
    category: [...new Set(paths)].join(' + ') || null,
    partnerAmount:
      txn.shared == null
        ? null
        : sumMoney(txn.splits.filter((s) => s.budget.ownerId !== payerId), (s) => s.amount.toNumber()),
  }
}

export async function lockCharges(tx: Prisma.TransactionClient, householdId: string, ids: readonly string[]): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "Transaction" WHERE "householdId" = ${householdId} AND id = ANY(${ids}) ORDER BY id FOR UPDATE`
}

async function changeCharge<T>(
  householdId: string,
  id: string,
  change: (tx: Prisma.TransactionClient, charge: LockedCharge) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await lockCharges(tx, householdId, [id])
    const charge = await tx.transaction.findFirst({ where: { id, householdId }, select: LOCKED_SELECT })
    if (!charge) throw new UserFacingError('Charge not found')
    return change(tx, charge)
  })
}

export function matchCategory<T extends { path: string }>(leaves: readonly T[], category: string): T[] {
  const normalize = (path: string) => path.trim().replace(/\s*[›>]\s*/g, '›').toLowerCase()
  const matches = leaves.filter((l) => normalize(l.path) === normalize(category))
  if (matches.length === 0) {
    const valid = [...new Set(leaves.map((l) => l.path))].join(', ')
    throw new UserFacingError(`No category "${category}". Valid categories: ${valid || 'none yet'}`)
  }
  return matches
}

export const NOTHING_LEFT = 'All of this charge is refunded, so there is nothing to file'

const SEARCH_LIMIT = 200

function matching(query: string): Prisma.TransactionWhereInput {
  const spellings = [...new Set([query, query.replace(/[‘’]/g, "'"), query.replace(/'/g, '’')])]
  const contains = spellings.map((text) => ({ contains: text, mode: 'insensitive' as const }))
  const typed = query.replace(/[$,]/g, '')
  const [, cents = ''] = typed.split('.')
  const amount = /^\d{1,7}(\.\d{0,2})?$/.test(typed) ? Number(typed) : null
  const range = amount == null ? null : { gte: amount, lt: (toCents(amount) + 10 ** (2 - cents.length)) / 100 }
  return {
    OR: [
      ...contains.flatMap((text) => [
        { merchant: text },
        { note: text },
        { splits: { some: { budget: { OR: [{ label: text }, { parent: { label: text } }] } } } },
      ]),
      ...(range ? [{ amount: range }, { refund: range }] : []),
    ],
  }
}

export async function getTransactions({ year, month, ownerId, q }: MonthSel & { ownerId: string; q: string }) {
  const { householdId, userId } = await requireHousehold()
  const query = q.trim()
  const where: Prisma.TransactionWhereInput = {
    AND: [
      { householdId },
      query ? matching(query) : { date: monthRange({ year, month }) },
      ownerId ? { OR: [{ ownerId }, { ownerId: null }] } : {},
    ],
  }
  const [rows, all, leaves, linkedBanks, members] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: TRANSACTION_ORDER,
      take: query ? SEARCH_LIMIT : undefined,
      select: {
        ...FILING_SELECT,
        id: true,
        merchant: true,
        date: true,
        originalAmount: true,
        refund: true,
        refundSince: true,
        refunds: { select: { amount: true } },
        note: true,
        account: { select: { name: true, nickname: true, mask: true } },
      },
    }),
    prisma.transaction.aggregate({ where, _count: true, _sum: { amount: true } }),
    fileableLeaves(householdId),
    prisma.plaidItem.count({ where: { householdId, investmentsOnly: false } }),
    prisma.user.count({ where: { householdId } }),
  ])
  return {
    charges: rows.map(({ splits, shared, account, refundSince, refunds, ...row }) => ({
      ...row,
      date: row.date.toISOString(),
      amount: row.amount.toNumber(),
      originalAmount: row.originalAmount?.toNumber() ?? null,
      refund: row.refund.toNumber(),
      refundReceived: sumMoney(refunds, (r) => r.amount.toNumber()),
      refundSince: refundSince && isoDay(refundSince),
      account: account && [account.nickname || account.name, account.mask && `•${account.mask}`].filter(Boolean).join(' '),
      filed: row.amount.isZero() || (splits.length > 0 && (members === 1 || shared != null)),
      ...filingOf({ ...row, splits, shared }, userId, leaves),
    })),
    count: all._count,
    total: all._sum.amount?.toNumber() ?? 0,
    categories: [...new Set(leaves.map((l) => l.path))].sort(),
    hasLinkedBank: linkedBanks > 0,
  }
}

export type Transactions = Awaited<ReturnType<typeof getTransactions>>
export type Charge = Transactions['charges'][number]

export function splitsFor(
  leaves: readonly BudgetLeaf[],
  payerId: string,
  amount: number,
  path: string,
  partnerCents: number | null
): SplitInput[] {
  const payerCents = toCents(amount) - (partnerCents ?? 0)
  const splits: SplitInput[] = []
  if (payerCents > 0) {
    const payerLeaf = leaves.find((l) => l.ownerId === payerId && l.path === path)
    if (!payerLeaf) throw new UserFacingError(`The person who paid has no "${path}" category`)
    splits.push({ budgetId: payerLeaf.id, amount: payerCents / 100 })
  }
  if (partnerCents != null && partnerCents > 0) {
    const partnerLeaf = leaves.find((l) => l.ownerId !== payerId && l.path === path)
    if (!partnerLeaf) throw new UserFacingError(`Only one of you has a "${path}" category, so it can’t be split`)
    splits.push({ budgetId: partnerLeaf.id, amount: partnerCents / 100 })
  }

  if (!splitsFit(amount, splits)) throw new UserFacingError('The partner share must be between $0 and the full charge')
  return splits
}

async function refile(
  tx: Prisma.TransactionClient,
  lines: readonly BudgetLeaf[],
  payerId: string,
  txnId: string,
  amount: number,
  path: string | null,
  partnerCents: number | null
): Promise<void> {
  if (amount === 0) throw new UserFacingError(NOTHING_LEFT)
  const splits = path == null ? [] : splitsFor(lines, payerId, amount, path, partnerCents)
  const shared = path == null || partnerCents == null ? null : partnerCents > 0

  await replaceSplits(tx, txnId, splits)
  await tx.transaction.update({ where: { id: txnId }, data: { shared } })
}

export async function createTransaction(
  householdId: string,
  { merchant, date, amount, ownerId, note }: {
    merchant: string
    date: string
    amount: number
    ownerId?: string | null
    note?: string | null
  }
): Promise<{ id: string }> {
  const name = merchant.trim()
  if (!name) throw new UserFacingError('Give the charge a merchant')
  if (amount <= 0) throw new UserFacingError('Amount must be more than $0')
  if (ownerId) await assertMember(householdId, ownerId)

  return prisma.transaction.create({
    data: {
      householdId,
      merchant: name,
      date: parseDateOnly(date),
      amount,
      ownerId: ownerId ?? null,
      note: note?.trim() || null,
    },
    select: { id: true },
  })
}

export async function setTransactionAmount(
  householdId: string,
  { id, amount }: { id: string; amount: number }
): Promise<void> {
  if (amount <= 0) throw new UserFacingError('Amount must be more than $0')

  await changeCharge(householdId, id, async (tx, existing) => {
    if (existing.amount.equals(amount)) return
    if (existing.refund.gt(0)) throw new UserFacingError('This charge has a refund. Remove the refund before changing the amount.')

    const imported = existing.originalAmount ?? existing.amount
    const scaled = scaleSplits(
      existing.amount.toNumber(),
      amount,
      existing.splits.map((s) => ({ budgetId: s.budgetId, amount: s.amount.toNumber() }))
    )
    const stillFits = splitsFit(amount, scaled)

    await replaceSplits(tx, id, stillFits ? scaled : [])
    await tx.transaction.update({
      where: { id },
      data: {
        amount,
        originalAmount: imported.equals(amount) ? null : imported,
        ...(stillFits ? {} : { shared: null }),
      },
    })
  })
}

export async function setTransactionNote(
  householdId: string,
  { id, note }: { id: string; note: string }
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.transaction.updateMany({
      where: { id, householdId },
      data: { note: note.trim() || null },
    })
    if (count === 0) throw new UserFacingError('Charge not found')
    await tx.agentProposal.deleteMany({ where: { transactionId: id } })
  })
}

export async function setTransactionCategory(
  { userId, householdId }: Viewer,
  { id, path }: { id: string; path: string }
): Promise<void> {
  const leaves = await fileableLeaves(householdId)
  await changeCharge(householdId, id, async (tx, txn) => {
    const payerId = txn.ownerId ?? userId
    const { partnerAmount } = filingOf(txn, userId, leaves)
    const partnerCents = partnerAmount == null ? null : toCents(partnerAmount)
    await refile(tx, leaves, payerId, id, txn.amount.toNumber(), path, partnerCents)
  })
}

export async function setTransactionSplitAmount(
  { userId, householdId }: Viewer,
  { id, partnerAmount }: { id: string; partnerAmount: number }
): Promise<void> {
  const lines = await spendingLines(householdId)
  await changeCharge(householdId, id, async (tx, txn) => {
    if (txn.splits.length === 0) throw new UserFacingError('Pick a category first')
    const line = lines.find((l) => l.id === txn.splits[0].budgetId)
    if (!line) throw new UserFacingError('That category can’t take charges anymore. Pick another one first.')

    const amount = txn.amount.toNumber()
    const partnerCents = toCents(partnerAmount)
    if (partnerCents < 0 || partnerCents > toCents(amount)) {
      throw new UserFacingError('The partner share must be between $0 and the full charge')
    }
    await refile(tx, lines, txn.ownerId ?? userId, id, amount, line.path, partnerCents)
  })
}

export interface FileInput {
  id: string
  category: string | null
  partnerPercent?: number
  partnerAmount?: number
  overwrite?: boolean
}

async function fileTransaction(
  { userId, householdId }: Viewer,
  { id, category, partnerPercent, partnerAmount, overwrite }: FileInput
) {
  if (partnerPercent != null && partnerAmount != null) {
    throw new UserFacingError('Give partnerPercent or partnerAmount, not both')
  }

  const [filedCharges, leaves] = await Promise.all([filedWhere(householdId), fileableLeaves(householdId)])
  return changeCharge(householdId, id, async (tx, txn) => {
    const filed = await tx.transaction.count({ where: { AND: [{ id, householdId }, filedCharges] } })
    const now = filingOf(txn, userId, leaves)
    if (filed > 0 && !overwrite) {
      throw new UserFacingError(
        `${txn.merchant} is already filed under ${now.category}, partner share ${fmtMoney(now.partnerAmount ?? 0)}. Set overwrite to change it.`
      )
    }

    const amount = txn.amount.toNumber()
    const payerId = txn.ownerId ?? userId
    if (category == null) {
      await refile(tx, leaves, payerId, id, amount, null, null)
      return { merchant: txn.merchant, amount, category: null, partnerAmount: null }
    }

    const totalCents = toCents(amount)
    const share = partnerAmount ?? now.partnerAmount
    const partnerCents =
      partnerPercent != null ? shareCents(amount, partnerPercent) : share == null ? null : toCents(share)
    if (partnerCents != null && !(partnerCents >= 0 && partnerCents <= totalCents)) {
      throw new UserFacingError('The partner share must be between $0 and the full charge')
    }

    const payable = leaves.filter((l) => (l.ownerId === payerId) === (partnerCents ?? 0) < totalCents)
    const { path } = matchCategory(payable, category)[0]
    await refile(tx, leaves, payerId, id, amount, path, partnerCents)
    return { merchant: txn.merchant, amount, category: path, partnerAmount: partnerCents == null ? null : partnerCents / 100 }
  })
}

export async function fileTransactions(viewer: Viewer, items: readonly FileInput[]) {
  const results = []
  for (const item of items) {
    try {
      results.push({ id: item.id, ok: true, ...(await fileTransaction(viewer, item)) })
    } catch (error) {
      results.push({ id: item.id, ok: false, error: publicMessage(error) })
    }
  }
  return results
}

export async function deleteTransaction(householdId: string, { id }: { id: string }): Promise<void> {
  const [, { count }] = await prisma.$transaction([
    prisma.refund.updateMany({ where: { chargeId: id, householdId }, data: { ignored: true } }),
    prisma.transaction.deleteMany({ where: { id, householdId } }),
  ])
  if (count === 0) throw new UserFacingError('Charge not found')
}
