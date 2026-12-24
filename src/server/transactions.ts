import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import {
  replaceSplits,
  scaleSplits,
  shareCents,
  sumMoney,
  toCents,
  validateSplits,
  type BudgetLeaf,
  type SplitInput,
} from '@/lib/budget'
import { monthRange, parseDateOnly, type MonthSel } from '@/lib/date'
import { publicMessage, UserFacingError } from '@/lib/errors'
import { fmtMoney } from '@/lib/format'
import { fileableLeaves, filedWhere } from './budget'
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

export function matchCategory(leaves: readonly BudgetLeaf[], category: string): BudgetLeaf[] {
  const normalize = (path: string) => path.trim().replace(/\s*[›>]\s*/g, '›').toLowerCase()
  const matches = leaves.filter((l) => normalize(l.path) === normalize(category))
  if (matches.length === 0) {
    const valid = [...new Set(leaves.map((l) => l.path))].join(', ')
    throw new UserFacingError(`No category "${category}". Valid categories: ${valid || 'none yet'}`)
  }
  return matches
}

const SEARCH_LIMIT = 200

function matching(query: string): Prisma.TransactionWhereInput {
  const spellings = [...new Set([query, query.replace(/[‘’]/g, "'"), query.replace(/'/g, '’')])]
  const contains = spellings.map((text) => ({ contains: text, mode: 'insensitive' as const }))
  const typed = query.replace(/[$,]/g, '')
  const [, cents = ''] = typed.split('.')
  const amount = /^\d{1,7}(\.\d{0,2})?$/.test(typed) ? Number(typed) : null
  return {
    OR: [
      ...contains.flatMap((text) => [
        { merchant: text },
        { note: text },
        { splits: { some: { budget: { OR: [{ label: text }, { parent: { label: text } }] } } } },
      ]),
      ...(amount == null ? [] : [{ amount: { gte: amount, lt: (toCents(amount) + 10 ** (2 - cents.length)) / 100 } }]),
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
    charges: rows.map(({ splits, shared, account, ...row }) => ({
      ...row,
      date: row.date.toISOString(),
      amount: row.amount.toNumber(),
      originalAmount: row.originalAmount?.toNumber() ?? null,
      account: account && [account.nickname || account.name, account.mask && `•${account.mask}`].filter(Boolean).join(' '),
      filed: splits.length > 0 && (members === 1 || shared != null),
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

async function assertBudgets(householdId: string, budgetIds: readonly string[]): Promise<void> {
  if (budgetIds.length === 0) return
  const filable = new Set((await fileableLeaves(householdId)).map((l) => l.id))
  if (!budgetIds.every((id) => filable.has(id))) {
    throw new UserFacingError('Budget not found, or it cannot be filed into')
  }
}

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
    if (!payerLeaf) throw new UserFacingError(`No "${path}" budget to file into`)
    splits.push({ budgetId: payerLeaf.id, amount: payerCents / 100 })
  }
  if (partnerCents != null && partnerCents > 0) {
    const partnerLeaf = leaves.find((l) => l.ownerId !== payerId && l.path === path)
    if (!partnerLeaf) throw new UserFacingError(`Only one of you has a "${path}" budget, so it can't be split`)
    splits.push({ budgetId: partnerLeaf.id, amount: partnerCents / 100 })
  }

  const decision = validateSplits(amount, splits)
  if (!decision.ok) throw new UserFacingError(decision.error)
  return splits
}

async function refileTransaction(
  householdId: string,
  payerId: string,
  txnId: string,
  amount: number,
  path: string | null,
  partnerCents: number | null
): Promise<void> {
  if (path == null) {
    await prisma.$transaction((tx) => replaceSplits(tx, txnId, []))
    await prisma.transaction.update({ where: { id: txnId }, data: { shared: null } })
    return
  }

  const splits = splitsFor(await fileableLeaves(householdId), payerId, amount, path, partnerCents)
  const shared = partnerCents == null ? null : partnerCents > 0

  await prisma.$transaction(async (tx) => {
    await replaceSplits(tx, txnId, splits)
    await tx.transaction.update({ where: { id: txnId }, data: { shared } })
  })
}

export async function createTransaction(
  householdId: string,
  { merchant, date, amount, ownerId, note, budgetId }: {
    merchant: string
    date: string
    amount: number
    ownerId?: string | null
    note?: string | null
    budgetId?: string | null
  }
): Promise<{ id: string }> {
  const name = merchant.trim()
  if (!name) throw new UserFacingError('Give the transaction a merchant')
  if (amount <= 0) throw new UserFacingError('Amount must be more than $0')
  if (ownerId) await assertMember(householdId, ownerId)
  if (budgetId) await assertBudgets(householdId, [budgetId])

  return prisma.transaction.create({
    data: {
      householdId,
      merchant: name,
      date: parseDateOnly(date),
      amount,
      ownerId: ownerId ?? null,
      note: note?.trim() || null,
      splits: budgetId ? { create: [{ budgetId, amount }] } : undefined,
    },
    select: { id: true },
  })
}

export async function updateTransaction(
  householdId: string,
  args: {
    id: string
    merchant?: string | null
    date?: string | null
    amount?: number | null
    note?: string | null
    ownerId?: string | null
  }
): Promise<{ id: string }> {
  const existing = await prisma.transaction.findFirst({
    where: { id: args.id, householdId },
    select: {
      id: true,
      amount: true,
      originalAmount: true,
      splits: { select: { budgetId: true, amount: true } },
    },
  })
  if (!existing) throw new UserFacingError('Transaction not found')

  const merchant = args.merchant?.trim()
  if (args.merchant != null && !merchant) throw new UserFacingError('Give the transaction a merchant')
  if (args.amount != null && args.amount <= 0) throw new UserFacingError('Amount must be more than $0')
  if (args.ownerId) await assertMember(householdId, args.ownerId)

  const amountChanged = args.amount != null && !existing.amount.equals(args.amount)
  const nextAmount = args.amount
  const originalAmount = amountChanged && nextAmount != null
    ? (existing.originalAmount ?? existing.amount).equals(nextAmount)
      ? null
      : (existing.originalAmount ?? existing.amount)
    : undefined

  let nextSplits: SplitInput[] | undefined
  let unfile = false
  if (amountChanged && nextAmount != null && existing.splits.length > 0) {
    const scaled = scaleSplits(
      existing.amount.toNumber(),
      nextAmount,
      existing.splits.map((s) => ({ budgetId: s.budgetId, amount: s.amount.toNumber() }))
    )
    const decision = validateSplits(nextAmount, scaled)
    if (decision.ok) nextSplits = scaled
    else unfile = true
  }

  await prisma.$transaction(async (tx) => {
    if (nextSplits) await replaceSplits(tx, existing.id, nextSplits)
    if (unfile) await replaceSplits(tx, existing.id, [])
    if (args.note !== undefined) await tx.agentProposal.deleteMany({ where: { transactionId: existing.id } })
    await tx.transaction.update({
      where: { id: existing.id },
      data: {
        ...(merchant ? { merchant } : {}),
        ...(args.date != null ? { date: parseDateOnly(args.date) } : {}),
        ...(args.amount != null ? { amount: args.amount } : {}),
        ...(originalAmount !== undefined ? { originalAmount } : {}),
        ...(args.note !== undefined ? { note: args.note?.trim() || null } : {}),
        ...(args.ownerId !== undefined ? { ownerId: args.ownerId ?? null } : {}),
        ...(unfile ? { shared: null } : {}),
      },
    })
  })

  return { id: existing.id }
}

export async function setTransactionCategory(
  { userId, householdId }: Viewer,
  { id, path }: { id: string; path?: string | null }
): Promise<void> {
  const txn = await prisma.transaction.findFirst({
    where: { id, householdId },
    select: {
      amount: true,
      ownerId: true,
      shared: true,
      splits: { select: { amount: true, budget: { select: { ownerId: true } } } },
    },
  })
  if (!txn) throw new UserFacingError('Transaction not found')
  const payerId = txn.ownerId ?? userId
  const partnerCents =
    txn.shared == null
      ? null
      : txn.splits
          .filter((s) => s.budget.ownerId !== payerId)
          .reduce((sum, s) => sum + toCents(s.amount.toNumber()), 0)

  await refileTransaction(
    householdId,
    payerId,
    id,
    txn.amount.toNumber(),
    path ?? null,
    path != null ? partnerCents : null
  )
}

async function filedTransaction(householdId: string, id: string) {
  const txn = await prisma.transaction.findFirst({
    where: { id, householdId },
    select: { amount: true, ownerId: true, splits: { select: { budgetId: true }, take: 1 } },
  })
  if (!txn) throw new UserFacingError('Transaction not found')
  if (txn.splits.length === 0) throw new UserFacingError('Pick a budget category first')

  const leaf = (await fileableLeaves(householdId)).find((l) => l.id === txn.splits[0]!.budgetId)
  if (!leaf) throw new UserFacingError('Budget not found')
  return { amount: txn.amount.toNumber(), ownerId: txn.ownerId, path: leaf.path }
}

export async function setTransactionSplitAmount(
  { userId, householdId }: Viewer,
  { id, partnerAmount }: { id: string; partnerAmount: number }
): Promise<void> {
  const txn = await filedTransaction(householdId, id)
  const totalCents = toCents(txn.amount)
  const partnerCents = toCents(partnerAmount)
  if (partnerCents < 0 || partnerCents > totalCents) {
    throw new UserFacingError('The partner share must be between $0 and the transaction total')
  }

  await refileTransaction(householdId, txn.ownerId ?? userId, id, txn.amount, txn.path, partnerCents)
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

  const [txn, filed, leaves] = await Promise.all([
    prisma.transaction.findFirst({ where: { id, householdId }, select: { ...FILING_SELECT, merchant: true } }),
    filedWhere(householdId).then((where) => prisma.transaction.count({ where: { AND: [{ id, householdId }, where] } })),
    fileableLeaves(householdId),
  ])
  if (!txn) throw new UserFacingError('Transaction not found')
  const now = filingOf(txn, userId, leaves)
  if (filed > 0 && !overwrite) {
    throw new UserFacingError(
      `${txn.merchant} is already filed under ${now.category}, partner share ${fmtMoney(now.partnerAmount ?? 0)}. Set overwrite to change it.`
    )
  }

  const amount = txn.amount.toNumber()
  const payerId = txn.ownerId ?? userId
  if (category == null) {
    await refileTransaction(householdId, payerId, id, amount, null, null)
    return { merchant: txn.merchant, amount, category: null, partnerAmount: null }
  }

  const totalCents = toCents(amount)
  const share = partnerAmount ?? now.partnerAmount
  const partnerCents =
    partnerPercent != null ? shareCents(amount, partnerPercent) : share == null ? null : toCents(share)
  if (partnerCents != null && !(partnerCents >= 0 && partnerCents <= totalCents)) {
    throw new UserFacingError('The partner share must be between $0 and the transaction total')
  }

  const payable = leaves.filter((l) => (l.ownerId === payerId) === (partnerCents ?? 0) < totalCents)
  const { path } = matchCategory(payable, category)[0]!
  await refileTransaction(householdId, payerId, id, amount, path, partnerCents)
  return { merchant: txn.merchant, amount, category: path, partnerAmount: partnerCents == null ? null : partnerCents / 100 }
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
  const { count } = await prisma.transaction.deleteMany({
    where: { id, householdId },
  })
  if (count === 0) throw new UserFacingError('Transaction not found')
}
