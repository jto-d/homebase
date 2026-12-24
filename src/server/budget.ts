import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import {
  budgetLeaves,
  inheritedIds,
  matchBudgetLines,
  moveToFirstChild,
  nodePaths,
  PATH_SEPARATOR,
  returnToParent,
  roundCents,
  savingsNodeIds,
} from '@/lib/budget'
import { DEFAULT_GROUPS, DEFAULT_INCOME } from '@/lib/budgetDefaults'
import { addMonths, daysInMonth, maybeCurrentMonth, monthOrdinal, monthRange, utcDayOfMonth, type MonthSel } from '@/lib/date'
import { UserFacingError } from '@/lib/errors'
import { plural } from '@/lib/format'
import { assertMember, getHousehold } from './household'

export async function seedIfEmpty(householdId: string, ownerId: string): Promise<void> {
  await assertMember(householdId, ownerId)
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

interface BudgetOf extends MonthSel {
  ownerId: string
}

async function readMonth(householdId: string, { year, month, ownerId }: BudgetOf) {
  const range = monthRange({ year, month })
  const filed = await filedWhere(householdId)
  const [nodes, income, splits, ytdContributed, uncounted] = await Promise.all([
    prisma.budgetNode.findMany({
      where: { householdId, ownerId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      include: { months: { where: { year, month } } },
    }),
    prisma.incomeSource.findMany({
      where: { householdId, ownerId },
      orderBy: { position: 'asc' },
    }),
    prisma.transactionSplit.findMany({
      where: {
        budget: { householdId, ownerId },
        transaction: { ...filed, date: range },
      },
      select: { budgetId: true, amount: true, transaction: { select: { date: true } } },
    }),
    prisma.budgetNodeMonth.groupBy({
      by: ['nodeId'],
      _sum: { contributed: true },
      where: { node: { householdId, ownerId }, year, month: { lte: month } },
    }),
    uncountedCharges(householdId, ownerId, range),
  ])

  const contributedYtdBy = new Map(ytdContributed.map((row) => [row.nodeId, row._sum.contributed]))
  const savings = savingsNodeIds(nodes)
  const spentBy = new Map<string, number>()
  const dailySpend: number[] = Array(daysInMonth({ year, month })).fill(0)
  for (const { budgetId, amount, transaction } of splits) {
    if (savings.has(budgetId)) continue
    const day = utcDayOfMonth(transaction.date) - 1
    dailySpend[day] = roundCents(dailySpend[day] + amount.toNumber())
    spentBy.set(budgetId, roundCents((spentBy.get(budgetId) ?? 0) + amount.toNumber()))
  }

  return {
    nodes: nodes.map((node) => {
      const isSavings = savings.has(node.id)
      return {
        id: node.id,
        parentId: node.parentId,
        label: node.label,
        icon: node.icon,
        position: node.position,
        budget: node.months[0]?.budget?.toNumber() ?? 0,
        annualLimit: node.annualLimit?.toNumber() ?? null,
        isSavings,
        spent: isSavings ? (node.months[0]?.contributed?.toNumber() ?? 0) : (spentBy.get(node.id) ?? 0),
        ytd: isSavings ? (contributedYtdBy.get(node.id)?.toNumber() ?? 0) : 0,
      }
    }),
    income: income.map(({ id, label, amount }) => ({ id, label, amount: amount.toNumber() })),
    dailySpend,
    ...uncounted,
  }
}

export async function budgetMonth(householdId: string, budget: BudgetOf) {
  await seedIfEmpty(householdId, budget.ownerId)
  return readMonth(householdId, budget)
}

export async function getBudgetMonth(budget: BudgetOf) {
  const { household } = await getHousehold()
  const { id: householdId, budgetStartYear, budgetStartMonth } = household
  const last = addMonths(budget, -1)
  const started =
    budgetStartYear == null ||
    budgetStartMonth == null ||
    monthOrdinal(last) >= monthOrdinal({ year: budgetStartYear, month: budgetStartMonth })

  await seedIfEmpty(householdId, budget.ownerId)
  const [month, lastMonth] = await Promise.all([
    readMonth(householdId, budget),
    started && maybeCurrentMonth(budget) ? readMonth(householdId, { ...last, ownerId: budget.ownerId }) : null,
  ])
  return { ...month, lastMonth }
}

export type BudgetMonth = Awaited<ReturnType<typeof getBudgetMonth>>

export async function fileableLeaves(householdId: string) {
  const nodes = await prisma.budgetNode.findMany({
    where: { householdId },
    select: { id: true, label: true, parentId: true, ownerId: true, isSavings: true },
    orderBy: { position: 'asc' },
  })
  return budgetLeaves(nodes)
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
): Promise<string> {
  const name = label.trim()
  if (!name) throw new UserFacingError('Give it a name')
  await assertMember(householdId, ownerId)

  const parent =
    parentId == null
      ? null
      : await prisma.budgetNode.findFirst({
          where: { id: parentId, householdId, ownerId },
          select: { parent: { select: { parentId: true } } },
        })
  if (parentId != null && !parent) throw new UserFacingError('Budget not found')
  if (parent?.parent?.parentId != null) {
    throw new UserFacingError("Line items can't have their own line items")
  }

  const { nodes, taken } = await budgetLines(householdId)
  const siblings = nodes.filter((n) => n.ownerId === ownerId && n.parentId === parentId).length
  let unique = name
  for (let n = 2; taken(parentId, unique); n++) unique = `${name} ${n}`

  return prisma.$transaction(async (tx) => {
    const { id } = await tx.budgetNode.create({
      data: { householdId, ownerId, parentId, label: unique, icon, position: siblings },
    })
    if (parentId != null && siblings === 0) await moveToFirstChild(tx, parentId, id)
    await matchBudgetLines(tx, householdId)
    return id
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

  const lastLines = nodes.filter(
    (n) =>
      ids.has(n.id) &&
      nodes.some((p) => p.id === n.parentId && p.parentId != null) &&
      nodes.filter((s) => s.parentId === n.parentId).length === 1
  )
  await prisma.$transaction(async (tx) => {
    for (const line of lastLines) await returnToParent(tx, line.parentId!, line.id)
    await tx.budgetNode.deleteMany({ where: { id: { in: [...ids] }, householdId } })
  })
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
  { year, month, items }: MonthSel & { items: readonly { id: string; amount: number }[] }
): Promise<void> {
  if (items.some((i) => i.amount < 0)) throw new UserFacingError('A contribution cannot be negative')
  if (month < 1 || month > 12) throw new UserFacingError('That month does not exist')

  const nodes = await prisma.budgetNode.findMany({
    where: { householdId },
    select: { id: true, parentId: true, isSavings: true },
  })
  const savings = savingsNodeIds(nodes)
  for (const { id } of items) {
    if (!nodes.some((n) => n.id === id)) throw new UserFacingError('Budget not found')
    if (!savings.has(id)) throw new UserFacingError('This is not a savings category')
    if (nodes.some((n) => n.parentId === id)) {
      throw new UserFacingError('This is calculated from its line items')
    }
  }

  await prisma.$transaction(
    items.map(({ id: nodeId, amount: contributed }) =>
      prisma.budgetNodeMonth.upsert({
        where: { nodeId_year_month: { nodeId, year, month } },
        create: { nodeId, year, month, contributed },
        update: { contributed },
      })
    )
  )
}

export async function addIncomeSource(
  householdId: string,
  { ownerId, label, amount }: { ownerId: string; label: string; amount: number }
): Promise<string> {
  const name = label.trim()
  if (!name) throw new UserFacingError('Give the income source a name')
  if (amount < 0) throw new UserFacingError('Income cannot be negative')
  await assertMember(householdId, ownerId)

  const siblings = await prisma.incomeSource.count({ where: { householdId, ownerId } })
  const { id } = await prisma.incomeSource.create({
    data: { householdId, ownerId, label: name, amount, position: siblings },
  })
  return id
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
