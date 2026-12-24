import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { replaceSplits, shareCents, toCents, type BudgetLeaf } from '@/lib/budget'
import { publicMessage, UserFacingError } from '@/lib/errors'
import { fileableLeaves, filedWhere, seedIfEmpty } from './budget'
import { chargesWithHistory } from './inbox'
import { waitingNotes } from './notes'
import { requireHousehold, type Viewer } from './session'
import { matchCategory, splitsFor } from './transactions'
import { financialUpdates } from './updates'

export interface Answer {
  category: string
  partnerPercent: number
}

export interface ProposalInput {
  id: string
  category?: string | null
  partnerPercent?: number
  reason?: string
  options?: Answer[]
}

const answers = z.array(z.object({ category: z.string(), partnerPercent: z.number() }))

export async function getDigest() {
  const viewer = await requireHousehold()
  const { householdId, userId } = viewer
  const members = await prisma.user.findMany({ where: { householdId }, orderBy: { createdAt: 'asc' }, select: { id: true } })
  const memberIds = members.map((m) => m.id)
  for (const id of memberIds) await seedIfEmpty(householdId, id)
  const [found, leaves, lastRun, notes, updates] = await Promise.all([
    filedWhere(householdId).then((filed) => chargesWithHistory(viewer, { NOT: filed })),
    fileableLeaves(householdId),
    prisma.user.aggregate({ where: { householdId }, _max: { agentRanAt: true } }),
    waitingNotes(householdId),
    financialUpdates(householdId, memberIds),
  ])

  return {
    updates,
    agentRanAt: lastRun._max.agentRanAt?.toISOString() ?? null,
    leaves: leaves.map(({ ownerId, path }) => ({ ownerId, path })),
    notes,
    charges: found.charges.map(({ filed, partnerAmount, payer, category: saved, proposal, ...charge }) => {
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
        seen: proposal != null,
        partnerPercent: category && percent != null && fits({ category, partnerPercent: percent }) ? percent : null,
        reason: proposal?.reason ?? null,
        options: (answers.safeParse(proposal?.options).data ?? []).filter(fits),
      }
    }),
  }
}

export async function getWaitingCount(): Promise<number> {
  const { householdId, userId } = await requireHousehold()
  const filed = await filedWhere(householdId)
  return prisma.transaction.count({
    where: { householdId, OR: [{ ownerId: userId }, { ownerId: null }], NOT: filed },
  })
}

export type Digest = Awaited<ReturnType<typeof getDigest>>
export type WaitingCharge = Digest['charges'][number]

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
  if (!txn) throw new UserFacingError('Charge not found')

  const amount = txn.amount.toNumber()
  const payerId = txn.ownerId ?? userId
  const payable = leaves.filter((l) => l.ownerId === payerId)
  const check = (answer: Answer) => {
    const { path } = matchCategory(payable, answer.category)[0]
    splitsFor(leaves, payerId, amount, path, shareCents(amount, answer.partnerPercent))
    return { category: path, partnerPercent: answer.partnerPercent }
  }

  const path =
    category === undefined
      ? leaves.find((l) => l.id === txn.splits[0]?.budgetId)?.path
      : category === null
        ? null
        : matchCategory(payable, category)[0].path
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

export async function proposeTransactions(viewer: Viewer, items: readonly ProposalInput[]) {
  if ((await prisma.user.count({ where: { householdId: viewer.householdId } })) < 2) {
    throw new UserFacingError('Suggestions need two people in the household. Ask the person about each charge, then use file_transactions for what they approve.')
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
  amount: number
  category: string
  partnerAmount: number
}

type Filing = { id: string; amount?: number; category: string | null; partnerAmount: number | null }

async function fileBatch({ userId, householdId }: Viewer, items: readonly Filing[], expected: 'waiting' | 'filed') {
  const leaves = await fileableLeaves(householdId)
  return prisma.$transaction(async (tx) => {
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

export async function approveCharges(viewer: Viewer, { items }: { items: readonly Approval[] }) {
  return fileBatch(viewer, items, 'waiting')
}

export async function undoApproval(
  viewer: Viewer,
  { items }: { items: readonly { id: string; category: string | null }[] }
) {
  return fileBatch(viewer, items.map((item) => ({ ...item, partnerAmount: null })), 'filed')
}
