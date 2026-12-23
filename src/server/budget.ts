import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import {
  budgetLeaves,
  monthOrdinal,
  monthRange,
  rentNodeIds,
  roundCents,
  savingsNodeIds,
} from '@/lib/budget'
import { DEFAULT_GROUPS, DEFAULT_INCOME } from '@/lib/budgetDefaults'
import { UserFacingError } from '@/lib/errors'
import { assertMember } from './household'
import { requireHousehold } from './session'

async function seedIfEmpty(householdId: string, ownerId: string): Promise<void> {
  const existing = await prisma.budgetNode.count({ where: { householdId, ownerId } })
  if (existing > 0) return

  await prisma.$transaction([
    ...DEFAULT_GROUPS.map((group, position) =>
      prisma.budgetNode.create({
        data: {
          householdId,
          ownerId,
          label: group.label,
          icon: group.icon,
          position,
          isSavings: group.isSavings ?? false,
          children: {
            create: group.categories.map((category, childPosition) => ({
              householdId,
              ownerId,
              label: category.label,
              icon: category.icon,
              position: childPosition,
              annualLimit: category.annualLimit ?? null,
            })),
          },
        },
      })
    ),
    ...DEFAULT_INCOME.map((income, position) =>
      prisma.incomeSource.create({
        data: { householdId, ownerId, label: income.label, sub: income.sub, position },
      })
    ),
  ])
}

export async function filedWhere(householdId: string): Promise<Prisma.TransactionWhereInput> {
  const paired = (await prisma.user.count({ where: { householdId } })) > 1
  return { splits: { some: {} }, ...(paired ? { shared: { not: null } } : {}) }
}

export async function uncountedCharges(householdId: string, ownerId: string, date: ReturnType<typeof monthRange>) {
  const sum = async (where: Prisma.TransactionWhereInput) => {
    const { _count, _sum } = await prisma.transaction.aggregate({
      _count: true,
      _sum: { amount: true },
      where: { AND: [{ householdId, date }, where] },
    })
    return { count: _count, total: _sum.amount?.toNumber() ?? 0 }
  }
  const [uncategorized, splitUndecided] = await Promise.all([
    sum({ splits: { none: {} }, OR: [{ ownerId }, { ownerId: null }] }),
    filedWhere(householdId).then((filed) => sum({ splits: { some: { budget: { ownerId } } }, NOT: filed })),
  ])
  return { uncategorized, splitUndecided }
}

async function carriedBalances({
  householdId,
  ownerId,
  sel,
  nodes,
  household,
  filed,
}: {
  householdId: string
  ownerId: string
  sel: { year: number; month: number }
  nodes: readonly { id: string; rollsOver: boolean; createdAt: Date }[]
  household: { budgetStartYear: number | null; budgetStartMonth: number | null } | null
  filed: Prisma.TransactionWhereInput
}): Promise<Map<string, number>> {
  const rollsOverNodes = nodes.filter((n) => n.rollsOver)
  const result = new Map<string, number>()
  if (rollsOverNodes.length === 0) return result

  const householdStart =
    household?.budgetStartYear != null && household?.budgetStartMonth != null
      ? { year: household.budgetStartYear, month: household.budgetStartMonth }
      : null

  const effectiveStart = (node: { createdAt: Date }) => {
    const created = { year: node.createdAt.getUTCFullYear(), month: node.createdAt.getUTCMonth() + 1 }
    return householdStart && monthOrdinal(householdStart) > monthOrdinal(created) ? householdStart : created
  }

  const selOrd = monthOrdinal(sel)
  const globalStart = rollsOverNodes
    .map(effectiveStart)
    .reduce((min, s) => (monthOrdinal(s) < monthOrdinal(min) ? s : min))

  const [priorSpend, priorOverrides] = await Promise.all([
    prisma.transactionSplit.groupBy({
      by: ['budgetId'],
      _sum: { amount: true },
      where: {
        budget: { householdId, ownerId, rollsOver: true },
        transaction: { ...filed, date: { gte: monthRange(globalStart).gte, lt: monthRange(sel).gte } },
      },
    }),
    prisma.budgetNodeMonth.findMany({
      where: { node: { householdId, ownerId, rollsOver: true }, budget: { not: null } },
      select: { nodeId: true, year: true, month: true, budget: true },
    }),
  ])

  const priorSpendBy = new Map(priorSpend.map((row) => [row.budgetId, row._sum.amount?.toNumber() ?? 0]))
  const overridesByNode = new Map<string, Map<number, number>>()
  for (const row of priorOverrides) {
    const byMonth = overridesByNode.get(row.nodeId) ?? new Map<number, number>()
    byMonth.set(monthOrdinal({ year: row.year, month: row.month }), row.budget!.toNumber())
    overridesByNode.set(row.nodeId, byMonth)
  }

  for (const node of rollsOverNodes) {
    const startOrd = monthOrdinal(effectiveStart(node))
    if (startOrd >= selOrd) {
      result.set(node.id, 0)
      continue
    }
    const overrides = overridesByNode.get(node.id)
    let budgeted = 0
    for (let ord = startOrd; ord < selOrd; ord++) {
      budgeted += overrides?.get(ord) ?? 0
    }
    result.set(node.id, roundCents(budgeted - (priorSpendBy.get(node.id) ?? 0)))
  }

  return result
}

export async function budgetMonth(
  householdId: string,
  { year, month, ownerId }: { year: number; month: number; ownerId: string }
) {
  const member = await prisma.user.count({ where: { id: ownerId, householdId } })
  if (member === 0) throw new UserFacingError('That person is not in your household')

  await seedIfEmpty(householdId, ownerId)

  const range = monthRange({ year, month })
  const filed = await filedWhere(householdId)
  const lastMonthStart = new Date(Date.UTC(year, month - 2, 1))
  const [nodes, income, household, monthSpend, ytdContributed, trendSplits, uncounted] = await Promise.all([
    prisma.budgetNode.findMany({
      where: { householdId, ownerId },
      orderBy: { position: 'asc' },
      include: { months: { where: { year, month } } },
    }),
    prisma.incomeSource.findMany({
      where: { householdId, ownerId },
      orderBy: { position: 'asc' },
    }),
    prisma.household.findUnique({
      where: { id: householdId },
      select: { budgetStartYear: true, budgetStartMonth: true },
    }),
    prisma.transactionSplit.groupBy({
      by: ['budgetId'],
      _sum: { amount: true },
      where: {
        budget: { householdId, ownerId },
        transaction: { ...filed, date: range },
      },
    }),
    prisma.budgetNodeMonth.groupBy({
      by: ['nodeId'],
      _sum: { contributed: true },
      where: { node: { householdId, ownerId }, year, month: { lte: month } },
    }),
    prisma.transactionSplit.findMany({
      where: {
        budget: { householdId, ownerId },
        transaction: { ...filed, date: { gte: lastMonthStart, lt: range.lt } },
      },
      select: { budgetId: true, amount: true, transaction: { select: { date: true } } },
    }),
    uncountedCharges(householdId, ownerId, range),
  ])

  const spentBy = new Map(monthSpend.map((row) => [row.budgetId, row._sum.amount]))
  const contributedYtdBy = new Map(ytdContributed.map((row) => [row.nodeId, row._sum.contributed]))
  const savings = savingsNodeIds(nodes)
  const days = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()
  const dailySpend: number[] = Array(days(year, month)).fill(0)
  const lastMonthDailySpend: number[] = Array(days(year, month - 1)).fill(0)
  const rent = rentNodeIds(nodes)
  for (const split of trendSplits) {
    if (savings.has(split.budgetId) || rent.has(split.budgetId)) continue
    const date = split.transaction.date
    const series = date < range.gte ? lastMonthDailySpend : dailySpend
    const i = date.getUTCDate() - 1
    series[i] = roundCents(series[i] + split.amount.toNumber())
  }
  const carriedByNode = await carriedBalances({ householdId, ownerId, sel: { year, month }, nodes, household, filed })

  return {
    nodes: nodes.map((node) => {
      const isSavingsNode = savings.has(node.id)
      return {
        id: node.id,
        parentId: node.parentId,
        label: node.label,
        icon: node.icon,
        position: node.position,
        budget: node.months[0]?.budget?.toNumber() ?? 0,
        annualLimit: node.annualLimit?.toNumber() ?? null,
        isSavings: isSavingsNode,
        rollsOver: node.rollsOver,
        spent: isSavingsNode
          ? (node.months[0]?.contributed?.toNumber() ?? 0)
          : (spentBy.get(node.id)?.toNumber() ?? 0),
        ytd: isSavingsNode ? (contributedYtdBy.get(node.id)?.toNumber() ?? 0) : 0,
        carried: carriedByNode.get(node.id) ?? 0,
      }
    }),
    income: income.map((source) => ({
      id: source.id,
      label: source.label,
      sub: source.sub,
      amount: source.amount.toNumber(),
      position: source.position,
    })),
    dailySpend,
    lastMonthDailySpend,
    ...uncounted,
  }
}

export type BudgetMonth = Awaited<ReturnType<typeof budgetMonth>>

export async function fileableLeaves(householdId: string) {
  const nodes = await prisma.budgetNode.findMany({
    where: { householdId },
    select: { id: true, label: true, parentId: true, ownerId: true, isSavings: true },
    orderBy: { position: 'asc' },
  })
  return budgetLeaves(nodes)
}

export async function getBudgetMonth(args: { year: number; month: number; ownerId: string }) {
  const { householdId } = await requireHousehold()
  return budgetMonth(householdId, args)
}

async function subtreeIds(householdId: string, id: string): Promise<string[]> {
  const children = await prisma.budgetNode.findMany({
    where: { householdId, parentId: id },
    select: { id: true },
  })
  const grandchildren = await prisma.budgetNode.findMany({
    where: { householdId, parentId: { in: children.map((c) => c.id) } },
    select: { id: true },
  })
  return [id, ...children.map((c) => c.id), ...grandchildren.map((g) => g.id)]
}

interface CopyNode {
  id: string
  parentId: string | null
  label: string
  icon: string
  position: number
  budget: number
  annualLimit: number | null
  isSavings: boolean
}

interface CopyTarget {
  householdId: string
  ownerId: string
  year: number
  month: number
}

interface CopyData {
  householdId: string
  ownerId: string
  label: string
  icon: string
  position: number
  annualLimit: number | null
  isSavings: boolean
  months: { create: { year: number; month: number; budget: number } }
  children: { create: CopyData[] }
}

function copyNode(node: CopyNode, byParent: Map<string | null, CopyNode[]>, into: CopyTarget): CopyData {
  return {
    householdId: into.householdId,
    ownerId: into.ownerId,
    label: node.label,
    icon: node.icon,
    position: node.position,
    annualLimit: node.annualLimit,
    isSavings: node.isSavings,
    months: { create: { year: into.year, month: into.month, budget: node.budget } },
    children: { create: (byParent.get(node.id) ?? []).map((child) => copyNode(child, byParent, into)) },
  }
}

export async function addBudgetNode(
  householdId: string,
  { ownerId, parentId, label, icon }: { ownerId: string; parentId?: string | null; label: string; icon: string }
): Promise<void> {
  const name = label.trim()
  if (!name) throw new UserFacingError('Give it a name')
  await assertMember(householdId, ownerId)

  if (parentId != null) {
    const parent = await prisma.budgetNode.findFirst({
      where: { id: parentId, householdId, ownerId },
      select: { parent: { select: { parentId: true } } },
    })
    if (!parent) throw new UserFacingError('Budget not found')
    if (parent.parent?.parentId != null) {
      throw new UserFacingError("Line items can't have their own line items")
    }
  }

  const siblings = await prisma.budgetNode.count({
    where: { householdId, ownerId, parentId: parentId ?? null },
  })

  await prisma.budgetNode.create({
    data: { householdId, ownerId, parentId: parentId ?? null, label: name, icon, position: siblings },
  })
}

export async function renameBudgetNode(
  householdId: string,
  { id, label }: { id: string; label: string }
): Promise<void> {
  const name = label.trim()
  if (!name) throw new UserFacingError('Give it a name')

  const { count } = await prisma.budgetNode.updateMany({
    where: { id, householdId },
    data: { label: name },
  })
  if (count === 0) throw new UserFacingError('Budget not found')
}

export async function deleteBudgetNode(householdId: string, { id }: { id: string }): Promise<void> {
  const exists = await prisma.budgetNode.count({ where: { id, householdId } })
  if (exists === 0) throw new UserFacingError('Budget not found')

  const ids = await subtreeIds(householdId, id)
  const filed = await prisma.transactionSplit.count({ where: { budgetId: { in: ids } } })
  if (filed > 0) {
    throw new UserFacingError(
      `${filed} transaction${filed === 1 ? '' : 's'} still filed under this — refile them first`
    )
  }

  await prisma.budgetNode.deleteMany({ where: { id, householdId } })
}

export async function setNodeBudget(
  householdId: string,
  { id, year, month, budget }: { id: string; year: number; month: number; budget: number }
): Promise<void> {
  if (budget < 0) throw new UserFacingError('A budget cannot be negative')
  if (month < 1 || month > 12) throw new UserFacingError('That month does not exist')

  const node = await prisma.budgetNode.findFirst({
    where: { id, householdId },
    select: { _count: { select: { children: true } } },
  })
  if (!node) throw new UserFacingError('Budget not found')
  if (node._count.children > 0) {
    throw new UserFacingError('This is calculated from its line items')
  }

  await prisma.budgetNodeMonth.upsert({
    where: { nodeId_year_month: { nodeId: id, year, month } },
    create: { nodeId: id, year, month, budget },
    update: { budget },
  })
}

export async function setNodeAnnualLimit(
  householdId: string,
  { id, annualLimit }: { id: string; annualLimit?: number | null }
): Promise<void> {
  if (annualLimit != null && annualLimit < 0) throw new UserFacingError('A limit cannot be negative')

  const { count } = await prisma.budgetNode.updateMany({
    where: { id, householdId },
    data: { annualLimit: annualLimit ? annualLimit : null },
  })
  if (count === 0) throw new UserFacingError('Budget not found')
}

export async function setNodeContributed(
  householdId: string,
  { id, year, month, amount }: { id: string; year: number; month: number; amount: number }
): Promise<void> {
  if (amount < 0) throw new UserFacingError('A contribution cannot be negative')
  if (month < 1 || month > 12) throw new UserFacingError('That month does not exist')

  const nodes = await prisma.budgetNode.findMany({
    where: { householdId },
    select: { id: true, parentId: true, isSavings: true },
  })
  if (!nodes.some((n) => n.id === id)) throw new UserFacingError('Budget not found')
  if (!savingsNodeIds(nodes).has(id)) throw new UserFacingError('This is not a savings category')
  if (nodes.some((n) => n.parentId === id)) {
    throw new UserFacingError('This is calculated from its line items')
  }

  await prisma.budgetNodeMonth.upsert({
    where: { nodeId_year_month: { nodeId: id, year, month } },
    create: { nodeId: id, year, month, contributed: amount },
    update: { contributed: amount },
  })
}

export async function setNodeRollover(
  householdId: string,
  { id, rollsOver }: { id: string; rollsOver: boolean }
): Promise<void> {
  const nodes = await prisma.budgetNode.findMany({
    where: { householdId },
    select: { id: true, parentId: true, isSavings: true },
  })
  if (!nodes.some((n) => n.id === id)) throw new UserFacingError('Budget not found')
  if (savingsNodeIds(nodes).has(id)) {
    throw new UserFacingError('A savings category already accrues — it cannot also roll over')
  }

  await prisma.budgetNode.updateMany({ where: { id, householdId }, data: { rollsOver } })
}

export async function addIncomeSource(
  householdId: string,
  { ownerId, label, amount }: { ownerId: string; label: string; amount: number }
): Promise<void> {
  const name = label.trim()
  if (!name) throw new UserFacingError('Give the income source a name')
  if (amount < 0) throw new UserFacingError('Income cannot be negative')
  await assertMember(householdId, ownerId)

  const siblings = await prisma.incomeSource.count({ where: { householdId, ownerId } })
  await prisma.incomeSource.create({
    data: { householdId, ownerId, label: name, amount, position: siblings },
  })
}

export async function renameIncomeSource(
  householdId: string,
  { id, label }: { id: string; label: string }
): Promise<void> {
  const name = label.trim()
  if (!name) throw new UserFacingError('Give the income source a name')

  const { count } = await prisma.incomeSource.updateMany({
    where: { id, householdId },
    data: { label: name },
  })
  if (count === 0) throw new UserFacingError('Income source not found')
}

export async function setIncomeAmount(
  householdId: string,
  { id, amount }: { id: string; amount: number }
): Promise<void> {
  if (amount < 0) throw new UserFacingError('Income cannot be negative')

  const { count } = await prisma.incomeSource.updateMany({
    where: { id, householdId },
    data: { amount },
  })
  if (count === 0) throw new UserFacingError('Income source not found')
}

export async function removeIncomeSource(householdId: string, { id }: { id: string }): Promise<void> {
  const { count } = await prisma.incomeSource.deleteMany({
    where: { id, householdId },
  })
  if (count === 0) throw new UserFacingError('Income source not found')
}

export async function copyBudgetFrom(
  householdId: string,
  { fromOwnerId, toOwnerId, year, month }: { fromOwnerId: string; toOwnerId: string; year: number; month: number }
): Promise<void> {
  if (month < 1 || month > 12) throw new UserFacingError('That month does not exist')
  if (fromOwnerId === toOwnerId) throw new UserFacingError('That is the same person')
  await assertMember(householdId, fromOwnerId)
  await assertMember(householdId, toOwnerId)

  const source = await prisma.budgetNode.findMany({
    where: { householdId, ownerId: fromOwnerId },
    include: { months: { where: { year, month } } },
    orderBy: { position: 'asc' },
  })
  if (source.length === 0) throw new UserFacingError('They have not set up a budget yet')

  const byParent = new Map<string | null, CopyNode[]>()
  for (const node of source) {
    const siblings = byParent.get(node.parentId) ?? []
    siblings.push({
      id: node.id,
      parentId: node.parentId,
      label: node.label,
      icon: node.icon,
      position: node.position,
      budget: node.months[0]?.budget?.toNumber() ?? 0,
      annualLimit: node.annualLimit?.toNumber() ?? null,
      isSavings: node.isSavings,
    })
    byParent.set(node.parentId, siblings)
  }

  await prisma.$transaction(async (tx) => {
    const old = await tx.budgetNode.findMany({
      where: { householdId, ownerId: toOwnerId },
      select: { id: true },
    })

    const filed = await tx.transactionSplit.findMany({
      where: { budgetId: { in: old.map((node) => node.id) } },
      select: { transactionId: true },
    })
    const unfiled = [...new Set(filed.map((split) => split.transactionId))]
    await tx.transactionSplit.deleteMany({ where: { transactionId: { in: unfiled } } })
    await tx.transaction.updateMany({ where: { id: { in: unfiled } }, data: { shared: null } })

    await tx.budgetNode.deleteMany({ where: { householdId, ownerId: toOwnerId } })

    for (const root of byParent.get(null) ?? []) {
      await tx.budgetNode.create({
        data: copyNode(root, byParent, { householdId, ownerId: toOwnerId, year, month }),
      })
    }
  })
}

export async function copyBudgetFromLastMonth(
  householdId: string,
  { ownerId, year, month }: { ownerId: string; year: number; month: number }
): Promise<void> {
  if (month < 1 || month > 12) throw new UserFacingError('That month does not exist')
  await assertMember(householdId, ownerId)

  const prev = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 }
  const household = await prisma.household.findUnique({
    where: { id: householdId },
    select: { budgetStartYear: true, budgetStartMonth: true },
  })
  if (
    household?.budgetStartYear != null &&
    household.budgetStartMonth != null &&
    monthOrdinal(prev) < monthOrdinal({ year: household.budgetStartYear, month: household.budgetStartMonth })
  ) {
    throw new UserFacingError('This is the first month of the budget')
  }

  const nodes = await prisma.budgetNode.findMany({
    where: { householdId, ownerId },
    include: { months: { where: { year: prev.year, month: prev.month } } },
  })

  await prisma.$transaction(
    nodes.map((node) => {
      const budget = node.months[0]?.budget?.toNumber() ?? 0
      return prisma.budgetNodeMonth.upsert({
        where: { nodeId_year_month: { nodeId: node.id, year, month } },
        create: { nodeId: node.id, year, month, budget },
        update: { budget },
      })
    })
  )
}
