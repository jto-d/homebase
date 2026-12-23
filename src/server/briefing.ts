/**
 * The Briefing page: what an agent suggests for unfiled charges, and a person's approval of it.
 *
 * Functions taking a `Viewer` do no auth of their own — see src/server/budget.ts.
 */
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { replaceSplits, shareCents, toCents, type BudgetLeaf } from '@/lib/budget'
import { publicMessage, UserFacingError } from '@/lib/errors'
import { fileableLeaves, filedWhere } from './budget'
import { chargesWithHistory } from './inbox'
import { requireHousehold, type Viewer } from './session'
import { matchCategory, splitsFor } from './transactions'

/** A category and split to offer as one answer. */
export interface Answer {
  /** Category path. */
  category: string
  /** Share for whoever did not pay, 0-100. */
  partnerPercent: number
}

export interface ProposalInput {
  id: string
  /** Category path. Null clears it; undefined keeps the one it has. */
  category?: string | null
  /** Undefined means the agent isn't sure, so the page asks. */
  partnerPercent?: number
  reason?: string
  options?: Answer[]
}

const answers = z.array(z.object({ category: z.string(), partnerPercent: z.number() }))

/** Everything waiting for approval, with what the agent suggested. Reads the database only: no bank sync. */
export async function getDigest() {
  const viewer = await requireHousehold()
  const { householdId, userId } = viewer
  const [found, leaves, lastRun] = await Promise.all([
    filedWhere(householdId).then((filed) => chargesWithHistory(viewer, { NOT: filed })),
    fileableLeaves(householdId),
    prisma.user.aggregate({ where: { householdId }, _max: { agentRanAt: true } }),
  ])

  return {
    agentRanAt: lastRun._max.agentRanAt?.toISOString() ?? null,
    leaves: leaves.map(({ ownerId, path }) => ({ ownerId, path })),
    charges: found.charges.map(({ filed, partnerAmount, payer, category: saved, proposal, ...charge }) => {
      // Budgets change after a suggestion is saved, so offer only what could still be approved.
      const fits = ({ category, partnerPercent }: Answer) => {
        try {
          const cents = shareCents(charge.amount, partnerPercent)
          return splitsFor(leaves, charge.ownerId ?? userId, charge.amount, category, cents).length > 0
        } catch {
          return false
        }
      }
      const category = saved && fits({ category: saved, partnerPercent: 0 }) ? saved : null
      const percent = proposal?.partnerPercent ?? null
      return {
        ...charge,
        category,
        /** The agent has looked at this charge since its note last changed. */
        seen: proposal != null,
        partnerPercent: category && percent != null && fits({ category, partnerPercent: percent }) ? percent : null,
        reason: proposal?.reason ?? null,
        options: (answers.safeParse(proposal?.options).data ?? []).filter(fits),
      }
    }),
  }
}

export type Digest = Awaited<ReturnType<typeof getDigest>>
export type WaitingCharge = Digest['charges'][number]

/** Save one suggestion. Never files anything, and refuses a charge that is already filed. */
async function propose(
  { userId, householdId }: Viewer,
  leaves: readonly BudgetLeaf[],
  { id, category, partnerPercent, reason, options }: ProposalInput
) {
  const txn = await prisma.transaction.findFirst({
    where: { id, householdId },
    select: {
      merchant: true,
      amount: true,
      ownerId: true,
      splits: { select: { budgetId: true }, take: 1 },
    },
  })
  if (!txn) throw new UserFacingError('Transaction not found')

  const amount = txn.amount.toNumber()
  const payerId = txn.ownerId ?? userId
  const payable = leaves.filter((l) => l.ownerId === payerId)
  /** Throws unless this answer could be approved as it stands. */
  const check = (answer: Answer) => {
    const { path } = matchCategory(payable, answer.category)[0]!
    splitsFor(leaves, payerId, amount, path, shareCents(amount, answer.partnerPercent))
    return { category: path, partnerPercent: answer.partnerPercent }
  }

  const path =
    category === undefined
      ? leaves.find((l) => l.id === txn.splits[0]?.budgetId)?.path
      : category === null
        ? null
        : matchCategory(payable, category)[0]!.path
  if (partnerPercent != null) {
    if (!path) throw new UserFacingError('Give a category with partnerPercent')
    check({ category: path, partnerPercent })
  }
  const proposal = {
    partnerPercent: partnerPercent ?? null,
    reason: reason?.trim() || null,
    options: options?.map(check) ?? [],
  }

  await prisma.$transaction(async (tx) => {
    // Conditional, and it locks the row: a person may be approving this charge right now.
    const { count } = await tx.transaction.updateMany({
      where: { id, householdId, shared: null, amount: txn.amount },
      data: { shared: null },
    })
    if (count === 0) throw new UserFacingError(`${txn.merchant} is already approved, or just changed`)
    if (category !== undefined) await replaceSplits(tx, id, path ? splitsFor(leaves, payerId, amount, path, null) : [])
    await tx.agentProposal.upsert({
      where: { transactionId: id },
      create: { transactionId: id, ...proposal },
      update: { ...proposal, createdAt: new Date() },
    })
  })
  return { merchant: txn.merchant, amount, category: path ?? null, ...proposal }
}

/** Save an agent's suggestions. One bad item is reported in place and doesn't stop the rest. */
export async function proposeTransactions(viewer: Viewer, items: readonly ProposalInput[]) {
  // With nobody to split with, a category alone files a charge, so there is no unapproved state to propose into.
  if ((await prisma.user.count({ where: { householdId: viewer.householdId } })) < 2) {
    throw new UserFacingError('Suggestions need two people in the household. Use file_transactions instead.')
  }

  const leaves = await fileableLeaves(viewer.householdId)
  const results = []
  for (const item of items) {
    try {
      results.push({ id: item.id, ok: true, ...(await propose(viewer, leaves, item)) })
    } catch (error) {
      results.push({ id: item.id, ok: false, error: publicMessage(error) })
    }
  }
  if (results.some((r) => r.ok)) {
    await prisma.user.update({ where: { id: viewer.userId }, data: { agentRanAt: new Date() } })
  }
  return results
}

export interface Approval {
  id: string
  /** The amount the person saw. A charge that has changed since is skipped. */
  amount: number
  /** Category path. */
  category: string
  /** Dollars for whoever did not pay. 0 means not split. */
  partnerAmount: number
}

/** Where a charge should end up. A null share is undecided; a null category is unfiled. */
type Filing = { id: string; amount?: number; category: string | null; partnerAmount: number | null }

/**
 * Write many filings in one transaction, so a large approval is a handful of
 * queries and lands whole or not at all. Charges that are no longer in the
 * expected state are skipped, never overwritten.
 */
async function fileBatch({ userId, householdId }: Viewer, items: readonly Filing[], expected: 'waiting' | 'filed') {
  const leaves = await fileableLeaves(householdId)
  return prisma.$transaction(async (tx) => {
    // Clearing the decision locks the rows, so the other person can't file the same charges meanwhile.
    const locked = await tx.transaction.updateManyAndReturn({
      where: {
        householdId,
        id: { in: items.map((i) => i.id) },
        shared: expected === 'waiting' ? null : { not: null },
      },
      data: { shared: null },
      select: { id: true, amount: true, ownerId: true },
    })
    const rows = new Map(locked.map((row) => [row.id, row]))
    const ready = items.flatMap((item) => {
      const row = rows.get(item.id)
      if (!row || (item.amount != null && !row.amount.equals(item.amount))) return []
      const partnerCents = item.partnerAmount == null ? null : toCents(item.partnerAmount)
      const splits =
        item.category == null
          ? []
          : splitsFor(leaves, row.ownerId ?? userId, row.amount.toNumber(), item.category, partnerCents)
      return [{ id: item.id, partnerCents, splits }]
    })

    const ids = ready.map((r) => r.id)
    await tx.transactionSplit.deleteMany({ where: { transactionId: { in: ids } } })
    await tx.transactionSplit.createMany({
      data: ready.flatMap(({ id, splits }) => splits.map((split) => ({ transactionId: id, ...split }))),
    })
    const decided = ready.filter((r) => r.partnerCents != null)
    for (const shared of [true, false]) {
      const matching = decided.filter((r) => r.partnerCents! > 0 === shared).map((r) => r.id)
      await tx.transaction.updateMany({ where: { id: { in: matching } }, data: { shared } })
    }
    return { done: ids, skipped: items.map((i) => i.id).filter((id) => !ids.includes(id)) }
  })
}

/** File the charges a person approved, exactly as they saw them. */
export async function approveCharges(viewer: Viewer, { items }: { items: readonly Approval[] }) {
  return fileBatch(viewer, items, 'waiting')
}

/** Undo an approval: back to the category each charge had, with its split undecided. */
export async function undoApproval(
  viewer: Viewer,
  { items }: { items: readonly { id: string; category: string | null }[] }
) {
  return fileBatch(viewer, items.map((item) => ({ ...item, partnerAmount: null })), 'filed')
}
