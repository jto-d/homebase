/**
 * What the MCP tools read: the inbox, search, one person's month, and who owes whom.
 *
 * Functions here take a `Viewer` and do no auth of their own — see src/server/budget.ts.
 */
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { buildBudgetTree, monthRange, parseDateOnly, roundCents, type BudgetTreeNode } from '@/lib/budget'
import { publicMessage, UserFacingError } from '@/lib/errors'
import { memberLabel } from '@/lib/members'
import { budgetMonth, fileableLeaves, filedWhere, uncountedCharges } from './budget'
import { syncPlaidTransactions } from './plaid'
import type { Viewer } from './session'
import { splitMonth } from './split'
import { FILING_SELECT, filingOf, matchCategory, TRANSACTION_ORDER } from './transactions'

const membersOf = (householdId: string) =>
  prisma.user.findMany({
    where: { householdId },
    orderBy: { createdAt: 'asc' },
    select: { id: true, name: true, email: true },
  })

/** Find a member by first name, full name or email. */
async function findPerson(householdId: string, person: string) {
  const members = await membersOf(householdId)
  const wanted = person.trim().toLowerCase()
  const matches = members.filter((m) => {
    const label = memberLabel(m).toLowerCase()
    return [m.email.toLowerCase(), label, label.split(/\s+/)[0]].includes(wanted)
  })
  if (matches.length !== 1) {
    const options = members.map((m) => `${memberLabel(m)} (${m.email})`).join(', ')
    throw new UserFacingError(`${matches.length ? 'More than one' : 'No'} person matches "${person}". Options: ${options}`)
  }
  return matches[0]!
}

/** Distinct values with how often each appears, most frequent first. */
function tally<T>(values: readonly T[]): [T, number][] {
  const counts = new Map<T, number>()
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])
}

const historyKey = (ownerId: string | null, merchant: string) => `${ownerId}:${merchant.toLowerCase()}`

/** Matching charges, newest first, each with how its merchant was filed before. */
export async function chargesWithHistory(viewer: Viewer, where: Prisma.TransactionWhereInput, limit?: number) {
  const { householdId, userId } = viewer
  const scoped = { AND: [{ householdId }, where] }
  const [filed, leaves, members, all, rows] = await Promise.all([
    filedWhere(householdId),
    fileableLeaves(householdId),
    membersOf(householdId),
    prisma.transaction.aggregate({ _count: true, _sum: { amount: true }, where: scoped }),
    prisma.transaction.findMany({
      where: scoped,
      orderBy: TRANSACTION_ORDER,
      take: limit,
      select: {
        ...FILING_SELECT,
        id: true,
        date: true,
        merchant: true,
        originalAmount: true,
        note: true,
        proposal: { select: { partnerPercent: true, reason: true, options: true } },
        account: { select: { name: true, nickname: true, mask: true } },
      },
    }),
  ])

  const merchants = [...new Set(rows.map((r) => r.merchant))]
  const past = await prisma.transaction.findMany({
    where: { AND: [{ householdId }, filed, { merchant: { in: merchants, mode: 'insensitive' } }] },
    orderBy: TRANSACTION_ORDER,
    select: { ...FILING_SELECT, id: true, merchant: true },
  })

  const filedIds = new Set(past.map((p) => p.id))
  const pastBy = new Map<string, { category: string; partnerPercent: number }[]>()
  for (const p of past) {
    const { category, partnerAmount } = filingOf(p, userId, leaves)
    const key = historyKey(p.ownerId, p.merchant)
    const list = pastBy.get(key) ?? []
    list.push({ category: category!, partnerPercent: Math.round(((partnerAmount ?? 0) / p.amount.toNumber()) * 100) })
    pastBy.set(key, list)
  }

  const historyOf = (ownerId: string | null, merchant: string) => {
    const uses = pastBy.get(historyKey(ownerId, merchant)) ?? []
    return tally(uses.map((u) => u.category))
      .slice(0, 3)
      .map(([category, count]) => ({
        category,
        count,
        splits: tally(uses.filter((u) => u.category === category).map((u) => u.partnerPercent)).map(([partnerPercent, count]) => ({ partnerPercent, count })),
      }))
  }

  return {
    total: all._count,
    totalAmount: all._sum.amount?.toNumber() ?? 0,
    charges: rows.map((row) => {
      const payer = members.find((m) => m.id === row.ownerId)
      return {
        id: row.id,
        date: row.date.toISOString().slice(0, 10),
        merchant: row.merchant,
        amount: row.amount.toNumber(),
        originalAmount: row.originalAmount?.toNumber() ?? null,
        ownerId: row.ownerId,
        payer: payer ? memberLabel(payer) : 'joint',
        account: row.account && { name: row.account.nickname || row.account.name, lastFour: row.account.mask },
        note: row.note,
        // Every filed row's own merchant is in `merchants`, so `past` covers it.
        filed: filedIds.has(row.id),
        ...filingOf(row, userId, leaves),
        proposal: filedIds.has(row.id) ? null : row.proposal,
        history: historyOf(row.ownerId, row.merchant),
      }
    }),
  }
}

/** The same for an agent, without what only the page needs. */
async function charges(viewer: Viewer, where: Prisma.TransactionWhereInput, limit: number) {
  const found = await chargesWithHistory(viewer, where, limit)
  return {
    ...found,
    charges: found.charges.map(({ ownerId, originalAmount, history, ...charge }) => ({
      ...charge,
      history: history.map((h) => ({ ...h, splits: h.splits.slice(0, 3) })),
    })),
  }
}

/** Sync the banks, then list what still needs filing. A failed sync doesn't hide the inbox. */
export async function inbox(
  viewer: Viewer,
  { needs, person, limit }: { needs?: 'category' | 'split'; person?: string; limit: number }
) {
  const { householdId } = viewer
  const where: Prisma.TransactionWhereInput[] = [{ NOT: await filedWhere(householdId) }]
  if (needs) where.push({ splits: needs === 'category' ? { none: {} } : { some: {} } })
  if (person) where.push({ ownerId: (await findPerson(householdId, person)).id })

  let syncError: string | null = null
  try {
    await syncPlaidTransactions(householdId)
  } catch (error) {
    syncError = publicMessage(error)
  }

  const [found, leaves, members] = await Promise.all([
    charges(viewer, { AND: where }, limit),
    fileableLeaves(householdId),
    membersOf(householdId),
  ])
  return {
    syncError,
    ...found,
    categories: members.map((m) => ({
      person: memberLabel(m),
      paths: leaves.filter((l) => l.ownerId === m.id).map((l) => l.path),
    })),
  }
}

export async function searchTransactions(
  viewer: Viewer,
  { merchant, from, to, person, category, filed, limit }: {
    merchant?: string
    from?: string
    to?: string
    person?: string
    category?: string
    filed?: boolean
    limit: number
  }
) {
  const { householdId } = viewer
  const where: Prisma.TransactionWhereInput[] = []
  if (merchant) where.push({ merchant: { contains: merchant, mode: 'insensitive' } })
  if (from) where.push({ date: { gte: parseDateOnly(from) } })
  if (to) where.push({ date: { lte: parseDateOnly(to) } })
  if (person) where.push({ ownerId: (await findPerson(householdId, person)).id })
  if (category) {
    const leaves = matchCategory(await fileableLeaves(householdId), category)
    where.push({ splits: { some: { budgetId: { in: leaves.map((l) => l.id) } } } })
  }
  if (filed != null) {
    const isFiled = await filedWhere(householdId)
    where.push(filed ? isFiled : { NOT: isFiled })
  }
  return charges(viewer, { AND: where }, limit)
}

interface BudgetLine {
  name: string
  budget: number
  carried: number
  spent: number
  remaining: number
  savings?: true
  children?: BudgetLine[]
}

function budgetLine({ label, budget, carried, spent, isSavings, children }: BudgetTreeNode): BudgetLine {
  return {
    name: label,
    budget,
    carried,
    spent,
    remaining: roundCents(budget + carried - spent),
    ...(isSavings ? { savings: true } : {}),
    ...(children.length > 0 ? { children: children.map(budgetLine) } : {}),
  }
}

/** One person's budget for a `YYYY-MM` month, and how much spend isn't in it yet. */
export async function personBudget(viewer: Viewer, { month: input, person }: { month: string; person?: string }) {
  const { householdId, userId } = viewer
  const [year, month] = input.split('-').map(Number) as [number, number]
  const members = await membersOf(householdId)
  const owner = person ? await findPerson(householdId, person) : members.find((m) => m.id === userId)!

  const [nodeCount, uncounted] = await Promise.all([
    prisma.budgetNode.count({ where: { householdId, ownerId: owner.id } }),
    uncountedCharges(householdId, owner.id, monthRange({ year, month })),
  ])

  return {
    person: memberLabel(owner),
    month: input,
    ...uncounted,
    // budgetMonth seeds a default tree for someone with none; a read must not.
    categories:
      nodeCount === 0
        ? 'no budget yet'
        : buildBudgetTree((await budgetMonth(householdId, { year, month, ownerId: owner.id })).nodes).map(budgetLine),
  }
}

/** Who owes whom, and a `YYYY-MM` month's shared charges and paybacks, with people by name. */
export async function splitSummary({ householdId }: Viewer, { month: input }: { month: string }) {
  const [year, month] = input.split('-').map(Number) as [number, number]
  const [split, members, undecided] = await Promise.all([
    splitMonth(householdId, { year, month }),
    membersOf(householdId),
    filedWhere(householdId).then((filed) => prisma.transaction.count({ where: { householdId, NOT: filed } })),
  ])
  const nameOf = (id: string | null) => {
    const member = members.find((m) => m.id === id)
    return member ? memberLabel(member) : null
  }
  const owed = ({ debtorUserId, creditorUserId, amount }: typeof split.outstanding) => ({
    from: nameOf(debtorUserId),
    to: nameOf(creditorUserId),
    amount,
  })

  return {
    month: input,
    outstanding: owed(split.outstanding),
    undecided,
    monthNet: owed(split.monthNet),
    charges: split.items.map((i) => ({
      id: i.transactionId,
      date: i.date.slice(0, 10),
      merchant: i.merchant,
      amount: i.amount,
      payer: nameOf(i.payerUserId),
      partnerAmount: i.owed,
    })),
    paybacks: split.settlements.map((s) => ({
      date: s.date.slice(0, 10),
      from: nameOf(s.fromUserId),
      to: nameOf(s.toUserId),
      amount: s.amount,
      note: s.note,
    })),
  }
}
