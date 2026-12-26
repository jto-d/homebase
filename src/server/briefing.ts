import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { replaceSplits, shareCents, toCents, type BudgetLeaf } from '@/lib/budget'
import { publicMessage, UserFacingError } from '@/lib/errors'
import { fileableLeaves, filedWhere, seedIfEmpty } from './budget'
import { membersOf } from './household'
import { chargesWithHistory, convertPercent, type Answer } from './inbox'
import { waitingNotes } from './notes'
import { refundDesk } from './refunds'
import { requireHousehold, type Viewer } from './session'
import { FILING_SELECT, filingOf, lockCharges, matchCategory, NOTHING_LEFT, splitsFor } from './transactions'
import { financialUpdates } from './updates'

export interface ProposalInput {
  id: string
  category?: string | null
  partnerPercent?: number
  reason?: string
  options?: Answer[]
}

export async function getDigest() {
  const viewer = await requireHousehold()
  const { householdId, userId } = viewer
  const memberIds = (await membersOf(householdId)).map((m) => m.id)
  for (const id of memberIds) await seedIfEmpty(householdId, id)
  const [found, leaves, lastRun, notes, updates, refunds] = await Promise.all([
    filedWhere(householdId).then((filed) => chargesWithHistory(viewer, { NOT: filed })),
    fileableLeaves(householdId),
    prisma.user.aggregate({ where: { householdId }, _max: { agentRanAt: true } }),
    waitingNotes(householdId),
    financialUpdates(householdId, memberIds),
    refundDesk(householdId, memberIds.length > 1),
  ])

  return {
    updates,
    refunds,
    agentRanAt: lastRun._max.agentRanAt?.toISOString() ?? null,
    leaves: leaves.map(({ ownerId, path, icon }) => ({ ownerId, path, icon })),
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
        options: (proposal?.options ?? []).filter(fits),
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
  members: readonly { id: string }[],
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
  if (amount === 0) throw new UserFacingError(NOTHING_LEFT)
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

  const toSave = (percent: number) => convertPercent(percent, txn.ownerId, members, userId)
  const saved = {
    ...proposal,
    partnerPercent: partnerPercent == null ? null : toSave(partnerPercent),
    options: proposal.options.map((o) => ({ ...o, partnerPercent: toSave(o.partnerPercent) })),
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
      create: { transactionId: id, ...saved },
      update: { ...saved, createdAt: new Date() },
    })
  })
  return { merchant: txn.merchant, amount, category: path ?? null, ...proposal }
}

export async function proposeTransactions(viewer: Viewer, items: readonly ProposalInput[]) {
  const members = await membersOf(viewer.householdId)
  if (members.length < 2) {
    throw new UserFacingError('Suggestions need two people in the household. Ask the person about each charge, then use file_transactions for what they approve.')
  }

  const leaves = await fileableLeaves(viewer.householdId)
  const results = []
  for (const item of items) {
    try {
      results.push({ id: item.id, ok: true, ...(await propose(viewer, leaves, members, item)) })
    } catch (error) {
      results.push({ id: item.id, ok: false, error: publicMessage(error) })
    }
  }
  if (results.some((r) => r.ok)) {
    await prisma.user.update({ where: { id: viewer.userId }, data: { agentRanAt: new Date() } })
  }
  return results
}

interface Filing {
  amount: number
  category: string
  partnerAmount: number
}

export interface Approval extends Filing {
  id: string
  note: string | null
}

export interface Undo {
  id: string
  category: string | null
  approved: Filing
}

const FILED_SELECT = { ...FILING_SELECT, id: true, note: true } satisfies Prisma.TransactionSelect

async function refileBatch<T extends { id: string }>(
  { userId, householdId }: Viewer,
  items: readonly T[],
  resultOf: (item: T, row: Prisma.TransactionGetPayload<{ select: typeof FILED_SELECT }>, leaves: readonly BudgetLeaf[], held: ReadonlySet<string>) =>
    { category: string | null; partnerCents: number | null } | null
) {
  const leaves = await fileableLeaves(householdId)
  const itemBy = new Map(items.map((item) => [item.id, item]))
  return prisma.$transaction(async (tx) => {
    await lockCharges(tx, householdId, [...itemBy.keys()])
    const rows = await tx.transaction.findMany({
      where: { householdId, id: { in: [...itemBy.keys()] } },
      select: FILED_SELECT,
    })
    const asking = await tx.purchaseNote.findMany({ where: { householdId }, select: { candidateIds: true } })
    const held = new Set(asking.flatMap((note) => note.candidateIds))

    const ready = rows.flatMap((row) => {
      const result = resultOf(itemBy.get(row.id)!, row, leaves, held)
      if (!result) return []
      const { category, partnerCents } = result
      const splits =
        category == null ? [] : splitsFor(leaves, row.ownerId ?? userId, row.amount.toNumber(), category, partnerCents)
      return [{ id: row.id, shared: partnerCents == null ? null : partnerCents > 0, splits }]
    })

    const ids = ready.map((r) => r.id)
    await tx.transactionSplit.deleteMany({ where: { transactionId: { in: ids } } })
    await tx.transactionSplit.createMany({
      data: ready.flatMap(({ id, splits }) => splits.map((split) => ({ transactionId: id, ...split }))),
    })
    for (const shared of [true, false, null]) {
      const matching = ready.filter((r) => r.shared === shared).map((r) => r.id)
      await tx.transaction.updateMany({ where: { id: { in: matching } }, data: { shared } })
    }
    return { done: ids, skipped: [...itemBy.keys()].filter((id) => !ids.includes(id)) }
  })
}

export async function approveCharges(viewer: Viewer, { items }: { items: readonly Approval[] }) {
  return refileBatch(viewer, items, (item, row, _leaves, held) => {
    const unchanged = row.shared == null && row.amount.equals(item.amount) && row.note === item.note
    if (!unchanged || held.has(row.id)) return null
    return { category: item.category, partnerCents: toCents(item.partnerAmount) }
  })
}

export async function undoApproval(viewer: Viewer, { items }: { items: readonly Undo[] }) {
  return refileBatch(viewer, items, ({ category, approved }, row, leaves) => {
    const now = filingOf(row, viewer.userId, leaves)
    const unchanged =
      row.amount.equals(approved.amount) &&
      now.category === approved.category &&
      now.partnerAmount === approved.partnerAmount
    return unchanged ? { category, partnerCents: null } : null
  })
}
