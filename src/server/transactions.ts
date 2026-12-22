/**
 * Transactions: the month's list, and every way to add, edit, file and split one.
 *
 * Functions taking `householdId` or a `Viewer` do no auth of their own — see
 * src/server/budget.ts.
 */
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import {
  monthRange,
  parseDateOnly,
  replaceSplits,
  scaleSplits,
  sumMoney,
  toCents,
  validateSplits,
  type BudgetLeaf,
  type MonthSel,
  type SplitInput,
} from '@/lib/budget'
import { publicMessage, UserFacingError } from '@/lib/errors'
import { fileableLeaves } from './budget'
import { assertMember } from './household'
import { requireHousehold, type Viewer } from './session'

/**
 * Newest first, with `id` last so the order is total: a Plaid sync stamps every
 * row in the batch with the same `createdAt` (Postgres evaluates now() once per
 * transaction), and without a unique tiebreak Postgres falls back to heap order —
 * which puts a row you just filed at the bottom of its date group, since an
 * UPDATE rewrites the tuple at the end of the heap.
 */
export const TRANSACTION_ORDER: Prisma.TransactionOrderByWithRelationInput[] = [
  { date: 'desc' },
  { createdAt: 'desc' },
  { id: 'desc' },
]

/**
 * The filed rule: splits exist and the share is decided. A solo household has no
 * share to decide, so splits are enough. Matches `isFiled` in v1's transactions page.
 */
export async function filedWhere(householdId: string): Promise<Prisma.TransactionWhereInput> {
  const paired = (await prisma.user.count({ where: { householdId } })) > 1
  return { splits: { some: {} }, ...(paired ? { shared: { not: null } } : {}) }
}

/** The columns `filingOf` needs. */
export const FILING_SELECT = {
  amount: true,
  ownerId: true,
  shared: true,
  splits: { select: { budgetId: true, amount: true, budget: { select: { ownerId: true, label: true } } } },
} satisfies Prisma.TransactionSelect

/**
 * How a transaction is filed: its category path, and the non-payer's share in
 * dollars. Null category = no splits; null share = not decided yet.
 */
export function filingOf(
  txn: Prisma.TransactionGetPayload<{ select: typeof FILING_SELECT }>,
  viewerId: string,
  leaves: readonly BudgetLeaf[]
): { category: string | null; partnerAmount: number | null } {
  const payerId = txn.ownerId ?? viewerId
  // A node that has since grown children is no longer a leaf, so fall back to its label.
  const paths = txn.splits.map((s) => leaves.find((l) => l.id === s.budgetId)?.path ?? s.budget.label)
  return {
    category: [...new Set(paths)].join(' + ') || null,
    partnerAmount:
      txn.shared == null
        ? null
        : sumMoney(txn.splits.filter((s) => s.budget.ownerId !== payerId), (s) => s.amount.toNumber()),
  }
}

/** The leaves a typed category path names, ignoring case and accepting `>` for `›`. */
export function matchCategory(leaves: readonly BudgetLeaf[], category: string): BudgetLeaf[] {
  const normalize = (path: string) => path.trim().replace(/\s*[›>]\s*/g, '›').toLowerCase()
  const matches = leaves.filter((l) => normalize(l.path) === normalize(category))
  if (matches.length === 0) {
    const valid = [...new Set(leaves.map((l) => l.path))].join(', ')
    throw new UserFacingError(`No category "${category}". Valid categories: ${valid || 'none yet'}`)
  }
  return matches
}

/** One month of the household's transactions, plus the leaves they file into. */
export async function getTransactionsMonth(sel: MonthSel) {
  const { householdId } = await requireHousehold()
  const [rows, leaves, linkedBanks] = await Promise.all([
    prisma.transaction.findMany({
      where: { householdId, date: monthRange(sel) },
      orderBy: TRANSACTION_ORDER,
      select: {
        id: true,
        merchant: true,
        date: true,
        amount: true,
        originalAmount: true,
        ownerId: true,
        shared: true,
        account: { select: { name: true, mask: true } },
        splits: { select: { budgetId: true, amount: true } },
      },
    }),
    fileableLeaves(householdId),
    prisma.plaidItem.count({ where: { householdId, investmentsOnly: false } }),
  ])
  return {
    transactions: rows.map((row) => ({
      ...row,
      date: row.date.toISOString(),
      amount: row.amount.toNumber(),
      originalAmount: row.originalAmount?.toNumber() ?? null,
      splits: row.splits.map((split) => ({ ...split, amount: split.amount.toNumber() })),
    })),
    leaves,
    hasLinkedBank: linkedBanks > 0,
  }
}

export type TransactionsMonth = Awaited<ReturnType<typeof getTransactionsMonth>>
export type Transaction = TransactionsMonth['transactions'][number]

/** How many of the month's transactions have no budget yet, across both people. */
export async function countUnfiled(sel: MonthSel): Promise<number> {
  const { householdId } = await requireHousehold()
  return prisma.transaction.count({ where: { householdId, date: monthRange(sel), splits: { none: {} } } })
}

/**
 * Splits may only target leaves outside a savings subtree. A parent's spend is
 * the sum of its children, so filing against one would count the money twice;
 * a savings node's spend is a typed transfer, not something a transaction can
 * add to. Reuses `fileableLeaves` so "filable" has one definition.
 */
async function assertBudgets(householdId: string, budgetIds: readonly string[]): Promise<void> {
  if (budgetIds.length === 0) return
  const filable = new Set((await fileableLeaves(householdId)).map((l) => l.id))
  if (!budgetIds.every((id) => filable.has(id))) {
    throw new UserFacingError('Budget not found, or it cannot be filed into')
  }
}

/**
 * Recompute a transaction's splits from a category path + the partner's share
 * in cents, and write both in one go. The single writer behind
 * `setTransactionCategory`, `setTransactionShared`, and
 * `setTransactionSplitAmount` — whichever one is called, the resulting splits
 * only ever depend on these inputs, never on what the splits used to be.
 *
 * `path == null` clears the transaction back to fully unfiled: no splits, no
 * share decision (there is nothing left to have decided).
 *
 * `partnerCents == null` means undecided (one payer-only split, `shared:
 * null`). Otherwise `shared` is derived from it: `0` = all on the payer
 * (`false`), anything else = the partner has a share (`true`) — including the
 * full amount, a straight reimbursement with one split on the partner's leaf.
 *
 * ponytail: a joint transaction (`ownerId` null) files to whoever clicked, via
 * `payerId`. Upgrade: prompt for a payer before allowing a joint txn to be filed.
 */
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

  const leaves = await fileableLeaves(householdId)
  const findLeaf = (ownerId: string) => leaves.find((l) => l.ownerId === ownerId && l.path === path)

  const shared = partnerCents == null ? null : partnerCents > 0
  const totalCents = toCents(amount)
  const payerCents = partnerCents == null ? totalCents : totalCents - partnerCents

  const splits: SplitInput[] = []
  if (payerCents > 0) {
    const payerLeaf = findLeaf(payerId)
    if (!payerLeaf) throw new UserFacingError(`No "${path}" budget to file into`)
    splits.push({ budgetId: payerLeaf.id, amount: payerCents / 100 })
  }
  if (partnerCents != null && partnerCents > 0) {
    const partnerLeaf = leaves.find((l) => l.ownerId !== payerId && l.path === path)
    if (!partnerLeaf) throw new UserFacingError(`Your partner has no "${path}" budget to split into`)
    splits.push({ budgetId: partnerLeaf.id, amount: partnerCents / 100 })
  }

  const decision = validateSplits(amount, splits)
  if (!decision.ok) throw new UserFacingError(decision.error)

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
      // One split for the full amount keeps the invariant true from birth;
      // no budget means unfiled, which is a valid state.
      splits: budgetId ? { create: [{ budgetId, amount }] } : undefined,
    },
    select: { id: true },
  })
}

/**
 * Changing the amount keeps any splits, scaled to the new total, so budget
 * spend and the split ratio stay in proportion. `originalAmount` is stamped
 * on the first edit and cleared when the amount is set back to it.
 */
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
    // ponytail: unfile if scaling would break the sum invariant (e.g. a 2¢
    // total with two splits). Revisit if tiny-amount edits become a thing.
    if (decision.ok) nextSplits = scaled
    else unfile = true
  }

  await prisma.$transaction(async (tx) => {
    if (nextSplits) await replaceSplits(tx, existing.id, nextSplits)
    if (unfile) await replaceSplits(tx, existing.id, [])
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

/**
 * The only way to file a transaction. Replace-all, so filing to a single budget
 * is just a one-element list and there is exactly one code path feeding spend.
 * An empty list unfiles.
 */
export async function setTransactionSplits(
  householdId: string,
  { transactionId, splits }: { transactionId: string; splits: readonly SplitInput[] }
): Promise<{ id: string }> {
  const txn = await prisma.transaction.findFirst({
    where: { id: transactionId, householdId },
    select: { id: true, amount: true },
  })
  if (!txn) throw new UserFacingError('Transaction not found')

  const input: SplitInput[] = splits.map((s) => ({ budgetId: s.budgetId, amount: s.amount }))
  await assertBudgets(householdId, input.map((s) => s.budgetId))

  const decision = validateSplits(txn.amount.toNumber(), input)
  if (!decision.ok) throw new UserFacingError(decision.error)

  await prisma.$transaction((tx) => replaceSplits(tx, txn.id, input))

  return { id: txn.id }
}

/**
 * File a transaction under a budget category (by path, spanning both
 * people's trees — same shape as `budgetLeaves`). `path: null` clears it back
 * to unfiled. Preserves whatever share decision was already made, so
 * changing the category on an already-split transaction re-splits at the
 * new path instead of silently collapsing it to one person.
 */
export async function setTransactionCategory(
  { userId, householdId }: Viewer,
  { id, path }: { id: string; path?: string | null }
): Promise<void> {
  const txn = await prisma.transaction.findFirst({
    where: { id, householdId },
    select: {
      amount: true,
      ownerId: true,
      splits: { select: { amount: true, budget: { select: { ownerId: true } } } },
    },
  })
  if (!txn) throw new UserFacingError('Transaction not found')
  const payerId = txn.ownerId ?? userId
  // Preserve the existing ratio, not just the true/false decision — a
  // custom split re-categorised should land at the same cents, not reset
  // to a fresh 50/50.
  const partnerCents = txn.splits.some((s) => s.budget.ownerId !== payerId)
    ? txn.splits.filter((s) => s.budget.ownerId !== payerId).reduce((sum, s) => sum + toCents(s.amount.toNumber()), 0)
    : null

  await refileTransaction(
    householdId,
    payerId,
    id,
    txn.amount.toNumber(),
    path ?? null,
    path != null ? partnerCents : null
  )
}

/** An already-categorised transaction, with the budget path it is filed under. */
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

/**
 * Decide whether a filed transaction is split with the other household
 * member. `shared: null` undoes the decision (back to "needs assignment")
 * without touching the category. Requires a category first — there is no
 * path to split without one.
 */
export async function setTransactionShared(
  { userId, householdId }: Viewer,
  { id, shared }: { id: string; shared?: boolean | null }
): Promise<void> {
  const txn = await filedTransaction(householdId, id)
  const partnerCents = shared == null ? null : shared ? Math.floor(toCents(txn.amount) / 2) : 0
  await refileTransaction(householdId, txn.ownerId ?? userId, id, txn.amount, txn.path, partnerCents)
}

/**
 * File a transaction with an exact partner share, for any ratio the two
 * fixed chips (50/50, all-on-payer) don't cover — including a straight
 * reimbursement at the full amount. Requires a category first, same as
 * `setTransactionShared`.
 */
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
  /** Category path, or null to unfile. */
  category: string | null
  /** 0–100. Give this or `partnerAmount`, not both. Neither means 0. */
  partnerPercent?: number
  /** Dollars. */
  partnerAmount?: number
  /** Required to change a transaction that is already filed. */
  overwrite?: boolean
}

/** Set a transaction's category and partner share together, or unfile it. */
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
  if (filed > 0 && !overwrite) {
    const now = filingOf(txn, userId, leaves)
    throw new UserFacingError(
      `${txn.merchant} is already filed under ${now.category}, partner share $${(now.partnerAmount ?? 0).toFixed(2)}. Set overwrite to change it.`
    )
  }

  const amount = txn.amount.toNumber()
  const payerId = txn.ownerId ?? userId
  if (category == null) {
    await refileTransaction(householdId, payerId, id, amount, null, null)
    return { merchant: txn.merchant, amount, category: null, partnerAmount: null }
  }

  const totalCents = toCents(amount)
  const partnerCents =
    partnerAmount != null ? toCents(partnerAmount) : Math.floor((totalCents * (partnerPercent ?? 0)) / 100)
  if (!(partnerCents >= 0 && partnerCents <= totalCents)) {
    throw new UserFacingError('The partner share must be between $0 and the transaction total')
  }

  // Match in the tree of whoever is paying; at a full reimbursement that is only the partner.
  const payable = leaves.filter((l) => (l.ownerId === payerId) === partnerCents < totalCents)
  const { path } = matchCategory(payable, category)[0]!
  await refileTransaction(householdId, payerId, id, amount, path, partnerCents)
  return { merchant: txn.merchant, amount, category: path, partnerAmount: partnerCents / 100 }
}

/** File a batch in order. One bad item is reported in place and doesn't stop the rest. */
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
  // Splits cascade with the transaction, so no budget is left half-filed.
  const { count } = await prisma.transaction.deleteMany({
    where: { id, householdId },
  })
  if (count === 0) throw new UserFacingError('Transaction not found')
}
