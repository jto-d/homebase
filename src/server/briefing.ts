/**
 * The Briefing page: what an agent suggests for unfiled charges, and a person's approval of it.
 *
 * Functions taking a `Viewer` do no auth of their own — see src/server/budget.ts.
 */
import { prisma } from '@/lib/prisma'
import { replaceSplits, toCents, type BudgetLeaf } from '@/lib/budget'
import { publicMessage, UserFacingError } from '@/lib/errors'
import { fileableLeaves } from './budget'
import type { Viewer } from './session'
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

/** The payer's odd cent stays with the payer. */
const shareCents = (amount: number, partnerPercent: number) => Math.floor((toCents(amount) * partnerPercent) / 100)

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
