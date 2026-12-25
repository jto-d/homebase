import type { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import {
  buildBudgetTree,
  nodePaths,
  PATH_SEPARATOR,
  roundCents,
  savingsNodeIds,
  sumMoney,
  toCents,
  type BudgetTreeNode,
} from '@/lib/budget'
import { dateRange, isoDay, isoMonth, parseDateOnly, parseMonth } from '@/lib/date'
import { UserFacingError } from '@/lib/errors'
import { memberLabel } from '@/lib/members'
import { fileableLeaves, filedWhere, readMonth, uncountedCharges } from './budget'
import { membersOf } from './household'
import { waitingNotes } from './notes'
import { syncBanks } from './plaid'
import type { Viewer } from './session'
import { splitMonth } from './split'
import { FILING_SELECT, filingOf, matchCategory, TRANSACTION_ORDER } from './transactions'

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
  return matches[0]
}

export async function personOrMe({ householdId, userId }: Viewer, person?: string) {
  return person ? findPerson(householdId, person) : (await membersOf(householdId)).find((m) => m.id === userId)!
}

function tally<T>(values: readonly T[]): [T, number][] {
  const counts = new Map<T, number>()
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])
}

export interface Answer {
  category: string
  partnerPercent: number
}

const answers = z.array(z.object({ category: z.string(), partnerPercent: z.number() }))

export function convertPercent(percent: number, ownerId: string | null, members: readonly { id: string }[], viewerId: string): number {
  return ownerId == null && members[0].id !== viewerId ? 100 - percent : percent
}

const historyKey = (ownerId: string | null, merchant: string) => `${ownerId}:${merchant.toLowerCase()}`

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
        refund: true,
        refundSince: true,
        note: true,
        proposal: { select: { partnerPercent: true, reason: true, options: true } },
        account: { select: { name: true, nickname: true, mask: true } },
      },
    }),
  ])

  const merchants = [...new Set(rows.map((r) => r.merchant))]
  const past = await prisma.transaction.findMany({
    where: { AND: [{ householdId }, filed, { amount: { gt: 0 } }, { merchant: { in: merchants, mode: 'insensitive' } }] },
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
      const forViewer = (percent: number) => convertPercent(percent, row.ownerId, members, userId)
      return {
        id: row.id,
        date: isoDay(row.date),
        merchant: row.merchant,
        amount: row.amount.toNumber(),
        originalAmount: row.originalAmount?.toNumber() ?? null,
        refund: row.refund.toNumber(),
        refundExpected: row.refundSince != null,
        ownerId: row.ownerId,
        payer: payer ? memberLabel(payer) : 'joint',
        account: row.account && { name: row.account.nickname || row.account.name, lastFour: row.account.mask },
        note: row.note,
        filed: filedIds.has(row.id),
        ...filingOf(row, userId, leaves),
        proposal:
          filedIds.has(row.id) || !row.proposal
            ? null
            : {
                partnerPercent: row.proposal.partnerPercent == null ? null : forViewer(row.proposal.partnerPercent),
                reason: row.proposal.reason,
                options: (answers.safeParse(row.proposal.options).data ?? []).map((o) => ({
                  ...o,
                  partnerPercent: forViewer(o.partnerPercent),
                })),
              },
        history: historyOf(row.ownerId, row.merchant),
      }
    }),
  }
}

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

export async function inbox(
  viewer: Viewer,
  { needs, person, limit }: { needs?: 'category' | 'split'; person?: string; limit: number }
) {
  const { householdId } = viewer
  const where: Prisma.TransactionWhereInput[] = [{ NOT: await filedWhere(householdId) }]
  if (needs) where.push({ splits: needs === 'category' ? { none: {} } : { some: {} } })
  if (person) where.push({ ownerId: (await findPerson(householdId, person)).id })

  await syncBanks(householdId)

  const [failing, found, leaves, members, notes] = await Promise.all([
    prisma.plaidItem.findMany({
      where: { householdId, syncError: { not: null } },
      orderBy: { id: 'asc' },
      select: { institutionName: true, syncError: true },
    }),
    charges(viewer, { AND: where }, limit),
    fileableLeaves(householdId),
    membersOf(householdId),
    waitingNotes(householdId),
  ])
  return {
    syncError: failing.map((b) => `${b.institutionName}: ${b.syncError}`).join(' ') || null,
    ...found,
    notes: notes.map(({ ownerId, ...note }) => ({
      ...note,
      person: memberLabel(members.find((m) => m.id === ownerId)!),
    })),
    categories: members.map((m) => ({
      person: memberLabel(m),
      paths: leaves.filter((l) => l.ownerId === m.id).map((l) => l.path),
    })),
  }
}

export async function searchTransactions(
  viewer: Viewer,
  { merchant, note, minAmount, maxAmount, from, to, person, category, filed, limit }: {
    merchant?: string
    note?: string
    minAmount?: number
    maxAmount?: number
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
  if (note) where.push({ note: { contains: note, mode: 'insensitive' } })
  if (minAmount != null || maxAmount != null) where.push({ amount: { gte: minAmount, lte: maxAmount } })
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
  spent: number
  remaining: number
  savings?: true
  contributedThisYear?: number
  annualLimit?: number
  followsSubscriptions?: { expected: number; replaced: boolean }
  children?: BudgetLine[]
}

function budgetLine({ label, budget, spent, isSavings, ytd, annualLimit, expected, children }: BudgetTreeNode): BudgetLine {
  return {
    name: label,
    budget,
    spent,
    remaining: roundCents(budget - spent),
    ...(isSavings ? { savings: true, contributedThisYear: ytd } : {}),
    ...(annualLimit != null ? { annualLimit } : {}),
    ...(expected && children.length === 0 ? { followsSubscriptions: { expected: expected.total, replaced: budget !== expected.total } } : {}),
    ...(children.length > 0 ? { children: children.map(budgetLine) } : {}),
  }
}

export async function personBudget(viewer: Viewer, { month: input, person }: { month: string; person?: string }) {
  const { householdId } = viewer
  const month = parseMonth(input)
  const owner = await personOrMe(viewer, person)
  const { nodes, income, uncategorized, splitUndecided } = await readMonth(householdId, { ...month, ownerId: owner.id })
  return {
    person: memberLabel(owner),
    month: input,
    uncategorized,
    splitUndecided,
    income: {
      total: sumMoney(income, (i) => i.amount),
      sources: income.map(({ label, amount }) => ({ name: label, amount })),
    },
    categories: nodes.length > 0 ? buildBudgetTree(nodes).map(budgetLine) : 'no budget yet',
  }
}

export async function spending(
  viewer: Viewer,
  { from, to, groupBy, person, merchant, category, limit }: {
    from: string
    to: string
    groupBy: 'month' | 'category' | 'merchant'
    person?: string
    merchant?: string
    category?: string
    limit: number
  }
) {
  const { householdId } = viewer
  const date = dateRange(from, to)
  const owner = await personOrMe(viewer, person)
  const [filed, uncounted, nodes] = await Promise.all([
    filedWhere(householdId),
    uncountedCharges(householdId, owner.id, date),
    prisma.budgetNode.findMany({
      where: { householdId, ownerId: owner.id },
      select: { id: true, label: true, parentId: true, isSavings: true },
    }),
  ])

  const paths = nodePaths(nodes)
  const savings = savingsNodeIds(nodes)
  let lines = nodes.filter((n) => !savings.has(n.id)).map((n) => ({ ...n, path: paths.get(n.id)! }))
  if (category) {
    const { path } = matchCategory(lines, category)[0]
    lines = lines.filter((l) => l.path === path || l.path.startsWith(path + PATH_SEPARATOR))
  }

  const shares = await prisma.transactionSplit.findMany({
    where: {
      budgetId: { in: lines.map((l) => l.id) },
      amount: { gt: 0 },
      transaction: {
        ...filed,
        householdId,
        date,
        ...(merchant ? { merchant: { contains: merchant, mode: 'insensitive' } } : {}),
      },
    },
    select: { budgetId: true, amount: true, transaction: { select: { merchant: true, date: true } } },
  })

  const totals = new Map<string, { cents: number; charges: number }>()
  for (const { budgetId, amount, transaction } of shares) {
    const key = {
      month: () => isoMonth(transaction.date),
      category: () => paths.get(budgetId)!,
      merchant: () => transaction.merchant,
    }[groupBy]()
    const group = totals.get(key) ?? { cents: 0, charges: 0 }
    totals.set(key, { cents: group.cents + toCents(amount.toNumber()), charges: group.charges + 1 })
  }

  return {
    person: memberLabel(owner),
    from,
    to,
    ...uncounted,
    total: sumMoney(shares, (s) => s.amount.toNumber()),
    charges: shares.length,
    groupCount: totals.size,
    groups: [...totals]
      .sort(([a, x], [b, y]) => (groupBy === 'month' ? a.localeCompare(b) : y.cents - x.cents))
      .slice(0, limit)
      .map(([name, { cents, charges }]) => ({ [groupBy]: name, amount: cents / 100, charges })),
  }
}

export async function splitSummary({ householdId }: Viewer, { month: input }: { month: string }) {
  const [split, members, undecided] = await Promise.all([
    splitMonth(householdId, parseMonth(input)),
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
    payments: split.settlements.map((s) => ({
      date: s.date.slice(0, 10),
      from: nameOf(s.fromUserId),
      to: nameOf(s.toUserId),
      amount: s.amount,
      note: s.note,
    })),
  }
}
