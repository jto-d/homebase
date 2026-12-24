import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import {
  budgetLeaves,
  inheritedIds,
  matchBudgetLines,
  nodePaths,
  PATH_SEPARATOR,
  rentNodeIds,
  roundCents,
  savingsNodeIds,
} from '@/lib/budget'
import { DEFAULT_GROUPS, DEFAULT_INCOME } from '@/lib/budgetDefaults'
import { addMonths, daysInMonth, monthOrdinal, monthRange, utcDayOfMonth, utcMonth, type MonthSel } from '@/lib/date'
import { UserFacingError } from '@/lib/errors'
import { plural } from '@/lib/format'
import { assertMember } from './household'
import { requireHousehold } from './session'

export async function seedIfEmpty(householdId: string, ownerId: string): Promise<void> {
  const existing = await prisma.budgetNode.count({ where: { householdId, ownerId } })
  if (existing > 0) return

  const income = DEFAULT_INCOME.map((source, position) => ({ householdId, ownerId, position, ...source }))
  if ((await prisma.budgetNode.count({ where: { householdId } })) > 0) {
    await prisma.$transaction(async (tx) => {
      await matchBudgetLines(tx, householdId, ownerId)
      await tx.incomeSource.createMany({ data: income })
    })
    return
  }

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
    prisma.incomeSource.createMany({ data: income }),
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
    const created = utcMonth(node.createdAt)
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
  const lastMonth = addMonths({ year, month }, -1)
  const [nodes, income, household, monthSpend, ytdContributed, trendSplits, uncounted] = await Promise.all([
    prisma.budgetNode.findMany({
      where: { householdId, ownerId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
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
        transaction: { ...filed, date: { gte: monthRange(lastMonth).gte, lt: range.lt } },
      },
      select: { budgetId: true, amount: true, transaction: { select: { date: true } } },
    }),
    uncountedCharges(householdId, ownerId, range),
  ])

  const spentBy = new Map(monthSpend.map((row) => [row.budgetId, row._sum.amount]))
  const contributedYtdBy = new Map(ytdContributed.map((row) => [row.nodeId, row._sum.contributed]))
  const savings = savingsNodeIds(nodes)
  const dailySpend: number[] = Array(daysInMonth({ year, month })).fill(0)
  const lastMonthDailySpend: number[] = Array(daysInMonth(lastMonth)).fill(0)
  const rent = rentNodeIds(nodes)
  for (const split of trendSplits) {
    if (savings.has(split.budgetId) || rent.has(split.budgetId)) continue
    const date = split.transaction.date
    const series = date < range.gte ? lastMonthDailySpend : dailySpend
    const i = utcDayOfMonth(date) - 1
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

async function budgetLines(householdId: string) {
  const nodes = await prisma.budgetNode.findMany({
    where: { householdId },
    select: { id: true, label: true, parentId: true, ownerId: true },
  })
  const paths = nodePaths(nodes)
  const taken = (parentId: string | null, label: string, except: ReadonlySet<string> = new Set()) => {
    const path = parentId != null ? `${paths.get(parentId)}${PATH_SEPARATOR}${label}` : label
    return nodes.some((n) => !except.has(n.id) && paths.get(n.id)!.toLowerCase() === path.toLowerCase())
  }
  const inBothBudgets = (id: string) => {
    const node = nodes.find((n) => n.id === id)
    if (!node) throw new UserFacingError('Budget not found')
    const matches = nodes.filter((n) => n.id === id || (n.ownerId !== node.ownerId && paths.get(n.id) === paths.get(id)))
    return { node, ids: new Set(matches.map((n) => n.id)) }
  }
  return { nodes, taken, inBothBudgets }
}

export async function addBudgetNode(
  householdId: string,
  { ownerId, parentId = null, label, icon }: { ownerId: string; parentId?: string | null; label: string; icon: string }
): Promise<void> {
  const name = label.trim()
  if (!name) throw new UserFacingError('Give it a name')
  await assertMember(householdId, ownerId)

  const parent =
    parentId == null
      ? null
      : await prisma.budgetNode.findFirst({
          where: { id: parentId, householdId, ownerId },
          select: {
            parent: { select: { parentId: true } },
            months: { where: { budget: { not: null } }, select: { year: true, month: true, budget: true } },
          },
        })
  if (parentId != null && !parent) throw new UserFacingError('Budget not found')
  if (parent?.parent?.parentId != null) {
    throw new UserFacingError("Line items can't have their own line items")
  }

  const { nodes, taken } = await budgetLines(householdId)
  const siblings = nodes.filter((n) => n.ownerId === ownerId && n.parentId === parentId).length
  let unique = name
  for (let n = 2; taken(parentId, unique); n++) unique = `${name} ${n}`

  await prisma.$transaction(async (tx) => {
    await tx.budgetNode.create({
      data: {
        householdId,
        ownerId,
        parentId,
        label: unique,
        icon,
        position: siblings,
        months: { create: siblings === 0 ? (parent?.months ?? []) : [] },
      },
    })
    await matchBudgetLines(tx, householdId)
  })
}

export async function renameBudgetNode(
  householdId: string,
  { id, label }: { id: string; label: string }
): Promise<void> {
  const name = label.trim()
  if (!name) throw new UserFacingError('Give it a name')

  const { taken, inBothBudgets } = await budgetLines(householdId)
  const { node, ids } = inBothBudgets(id)
  if (taken(node.parentId, name, ids)) throw new UserFacingError(`There is already a "${name}" here`)

  await prisma.budgetNode.updateMany({
    where: { id: { in: [...ids] }, householdId },
    data: { label: name },
  })
}

export async function deleteBudgetNode(householdId: string, { id }: { id: string }): Promise<void> {
  const { nodes, inBothBudgets } = await budgetLines(householdId)
  const { ids } = inBothBudgets(id)
  const subtree = [...inheritedIds(nodes, (n) => ids.has(n.id))]

  const filed = await prisma.transaction.count({
    where: { householdId, splits: { some: { budgetId: { in: subtree } } } },
  })
  if (filed > 0) {
    throw new UserFacingError(
      `${plural(filed, 'transaction')} across the household still filed under this — refile them first`
    )
  }

  await prisma.budgetNode.deleteMany({ where: { id: { in: [...ids] }, householdId } })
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

interface BudgetOf extends MonthSel {
  ownerId: string
}

async function copyAmounts(householdId: string, from: BudgetOf, to: BudgetOf): Promise<void> {
  const nodes = await prisma.budgetNode.findMany({
    where: { householdId },
    include: { months: { where: { year: from.year, month: from.month } } },
  })
  const paths = nodePaths(nodes)
  const amounts = new Map(
    nodes
      .filter((n) => n.ownerId === from.ownerId)
      .map((n) => [paths.get(n.id), n.months[0]?.budget?.toNumber() ?? 0])
  )

  await prisma.$transaction(
    nodes
      .filter((n) => n.ownerId === to.ownerId)
      .map(({ id: nodeId }) => {
        const { year, month } = to
        const budget = amounts.get(paths.get(nodeId)) ?? 0
        return prisma.budgetNodeMonth.upsert({
          where: { nodeId_year_month: { nodeId, year, month } },
          create: { nodeId, year, month, budget },
          update: { budget },
        })
      })
  )
}

export async function copyBudgetFrom(
  householdId: string,
  { fromOwnerId, toOwnerId, year, month }: { fromOwnerId: string; toOwnerId: string; year: number; month: number }
): Promise<void> {
  if (month < 1 || month > 12) throw new UserFacingError('That month does not exist')
  if (fromOwnerId === toOwnerId) throw new UserFacingError('That is the same person')
  await assertMember(householdId, fromOwnerId)
  await assertMember(householdId, toOwnerId)

  const source = await prisma.budgetNode.count({ where: { householdId, ownerId: fromOwnerId } })
  if (source === 0) throw new UserFacingError('They have not set up a budget yet')

  await prisma.$transaction((tx) => matchBudgetLines(tx, householdId, toOwnerId))
  await copyAmounts(householdId, { ownerId: fromOwnerId, year, month }, { ownerId: toOwnerId, year, month })
}

export async function copyBudgetFromLastMonth(
  householdId: string,
  { ownerId, year, month }: { ownerId: string; year: number; month: number }
): Promise<void> {
  if (month < 1 || month > 12) throw new UserFacingError('That month does not exist')
  await assertMember(householdId, ownerId)

  const prev = addMonths({ year, month }, -1)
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

  await copyAmounts(householdId, { ownerId, ...prev }, { ownerId, year, month })
}
