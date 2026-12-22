/**
 * Budget reads and writes, shared by v1's GraphQL resolvers and v2.
 *
 * Functions taking `householdId` do no auth of their own — callers gate first:
 * `requireAuth(ctx)` in a resolver, a `get*` wrapper or `action()` in v2.
 */
import { prisma } from '@/lib/prisma'
import {
  budgetLeaves,
  monthLeftover,
  monthOrdinal,
  monthRange,
  rentNodeIds,
  roundCents,
  savingsNodeIds,
  sumMoney,
} from '@/lib/budget'
import { DEFAULT_GROUPS, DEFAULT_INCOME } from '@/lib/budgetDefaults'
import { UserFacingError } from '@/lib/errors'
import { assertMember } from './household'
import { requireHousehold } from './session'

/**
 * Give a person the default tree the first time their budget is opened.
 *
 * Seeded per owner, not per household: the two budgets are separate, so a
 * partner's tree materialises when someone first looks at it.
 *
 * ponytail: seeding on the read path can double-seed if two first loads race.
 * Move it into upsertUserForSignIn/acceptInvite if that ever bites — the cost is
 * dragging budget defaults into the auth path for a case that needs two tabs
 * opened in the same second.
 */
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

/**
 * Balance through the end of the month before `sel`, per rollsOver node:
 * accrued budget minus spend since the later of the household's budget
 * start and the node's own creation. No extra queries when nothing rolls over.
 */
async function carriedBalances({
  householdId,
  ownerId,
  sel,
  nodes,
  household,
}: {
  householdId: string
  ownerId: string
  sel: { year: number; month: number }
  nodes: readonly { id: string; rollsOver: boolean; createdAt: Date }[]
  household: { budgetStartYear: number | null; budgetStartMonth: number | null } | null
}): Promise<Map<string, number>> {
  const rollsOverNodes = nodes.filter((n) => n.rollsOver)
  const result = new Map<string, number>()
  if (rollsOverNodes.length === 0) return result

  const householdStart =
    household?.budgetStartYear != null && household?.budgetStartMonth != null
      ? { year: household.budgetStartYear, month: household.budgetStartMonth }
      : null

  // A node created mid-year must not claim accrual from before it existed.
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
        transaction: { date: { gte: monthRange(globalStart).gte, lt: monthRange(sel).gte } },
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

/**
 * Balance through the end of the selected month for every accruing node
 * (`isSavings` or `rollsOver`) — what the Goals card totals as banked.
 *
 * `swept` is a second, independent term on top of whatever `carriedBalances`
 * already gives a rollover node: a deliberate one-time deposit, never
 * re-derived from budget-minus-spend, so it can't drift against the replay.
 * See the rollover-invariant note on `sweepUnspent`.
 *
 * Savings: lifetime contributed + lifetime swept, through `sel` — not
 * year-scoped like `ytd`, since a goal's progress shouldn't reset every
 * January. Rollover: `carried` (through the end of the *prior* month) plus
 * this month's own budget-minus-spend plus lifetime swept.
 */
async function bankedBalances({
  householdId,
  ownerId,
  sel,
  nodes,
  savings,
  carriedByNode,
  thisMonthByNode,
}: {
  householdId: string
  ownerId: string
  sel: { year: number; month: number }
  nodes: readonly { id: string; rollsOver: boolean }[]
  savings: Set<string>
  carriedByNode: Map<string, number>
  thisMonthByNode: Map<string, { budget: number; spent: number }>
}): Promise<{ banked: Map<string, number>; monthSwept: number }> {
  const accruing = nodes.filter((n) => n.rollsOver || savings.has(n.id))
  const banked = new Map<string, number>()
  if (accruing.length === 0) return { banked, monthSwept: 0 }

  const selOrd = monthOrdinal(sel)
  const rows = await prisma.budgetNodeMonth.findMany({
    where: {
      node: { householdId, ownerId },
      OR: [{ contributed: { not: null } }, { swept: { not: null } }],
    },
    select: { nodeId: true, year: true, month: true, contributed: true, swept: true },
  })

  const contributedByNode = new Map<string, number>()
  const sweptByNode = new Map<string, number>()
  let monthSwept = 0
  for (const row of rows) {
    const ord = monthOrdinal({ year: row.year, month: row.month })
    if (ord > selOrd) continue
    if (row.contributed != null) {
      contributedByNode.set(row.nodeId, (contributedByNode.get(row.nodeId) ?? 0) + row.contributed.toNumber())
    }
    if (row.swept != null) {
      const amount = row.swept.toNumber()
      sweptByNode.set(row.nodeId, (sweptByNode.get(row.nodeId) ?? 0) + amount)
      if (ord === selOrd) monthSwept = roundCents(monthSwept + amount)
    }
  }

  for (const node of accruing) {
    const swept = sweptByNode.get(node.id) ?? 0
    if (savings.has(node.id)) {
      banked.set(node.id, roundCents((contributedByNode.get(node.id) ?? 0) + swept))
    } else {
      const thisMonth = thisMonthByNode.get(node.id) ?? { budget: 0, spent: 0 }
      banked.set(node.id, roundCents((carriedByNode.get(node.id) ?? 0) + thisMonth.budget - thisMonth.spent + swept))
    }
  }

  return { banked, monthSwept }
}

/**
 * One person's whole budget for one month.
 *
 * Five queries, none of them per-row: the nodes (with just this month's
 * overrides joined in), the income sources, the household's budget start, a
 * grouped sum over splits for the month, and a grouped sum over savings
 * contributions for the year to date.
 *
 * The list comes back flat, with `parentId` on each node; `buildBudgetTree`
 * on the client shapes it and applies the roll-up rule. Nesting it into the
 * schema would freeze the two-deep cap into three payload types and give the
 * roll-up a second implementation to drift from.
 */
export async function budgetMonth(
  householdId: string,
  { year, month, ownerId }: { year: number; month: number; ownerId: string }
) {
  const member = await prisma.user.count({ where: { id: ownerId, householdId } })
  if (member === 0) throw new UserFacingError('That person is not in your household')

  await seedIfEmpty(householdId, ownerId)

  const range = monthRange({ year, month })
  const lastMonthStart = new Date(Date.UTC(year, month - 2, 1))
  const [nodes, income, household, monthSpend, ytdContributed, trendSplits] = await Promise.all([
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
        transaction: { date: range },
      },
    }),
    // Cumulative through the selected month — that's the year-to-date figure.
    prisma.budgetNodeMonth.groupBy({
      by: ['nodeId'],
      _sum: { contributed: true },
      where: { node: { householdId, ownerId }, year, month: { lte: month } },
    }),
    prisma.transactionSplit.findMany({
      where: {
        budget: { householdId, ownerId },
        transaction: { date: { gte: lastMonthStart, lt: range.lt } },
      },
      select: { budgetId: true, amount: true, transaction: { select: { date: true } } },
    }),
  ])

  const spentBy = new Map(monthSpend.map((row) => [row.budgetId, row._sum.amount]))
  const contributedYtdBy = new Map(ytdContributed.map((row) => [row.nodeId, row._sum.contributed]))
  const savings = savingsNodeIds(nodes)
  // Day 0 of the next month = the last day of this one.
  const days = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()
  const dailySpend: number[] = Array(days(year, month)).fill(0)
  const lastMonthDailySpend: number[] = Array(days(year, month - 1)).fill(0)
  // Rent is one fixed lump on the 1st; left in, it swamps the day-to-day pace.
  const rent = rentNodeIds(nodes)
  for (const split of trendSplits) {
    if (savings.has(split.budgetId) || rent.has(split.budgetId)) continue
    const date = split.transaction.date
    const series = date < range.gte ? lastMonthDailySpend : dailySpend
    const i = date.getUTCDate() - 1
    series[i] = roundCents(series[i] + split.amount.toNumber())
  }
  const carriedByNode = await carriedBalances({ householdId, ownerId, sel: { year, month }, nodes, household })

  const thisMonthByNode = new Map(
    nodes
      .filter((n) => n.rollsOver)
      .map((n) => [
        n.id,
        { budget: n.months[0]?.budget?.toNumber() ?? 0, spent: spentBy.get(n.id)?.toNumber() ?? 0 },
      ])
  )
  const { banked: bankedByNode, monthSwept } = await bankedBalances({
    householdId,
    ownerId,
    sel: { year, month },
    nodes,
    savings,
    carriedByNode,
    thisMonthByNode,
  })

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
        // Savings: the typed transfer for this month. Everything else: splits.
        spent: isSavingsNode
          ? (node.months[0]?.contributed?.toNumber() ?? 0)
          : (spentBy.get(node.id)?.toNumber() ?? 0),
        ytd: isSavingsNode ? (contributedYtdBy.get(node.id)?.toNumber() ?? 0) : 0,
        carried: carriedByNode.get(node.id) ?? 0,
        goalTarget: node.goalTarget?.toNumber() ?? null,
        banked: bankedByNode.get(node.id) ?? 0,
      }
    }),
    income: income.map((source) => ({
      id: source.id,
      label: source.label,
      sub: source.sub,
      amount: source.amount.toNumber(),
      position: source.position,
    })),
    budgetStartYear: household?.budgetStartYear ?? null,
    budgetStartMonth: household?.budgetStartMonth ?? null,
    monthSwept,
    dailySpend,
    lastMonthDailySpend,
  }
}

export type BudgetMonth = Awaited<ReturnType<typeof budgetMonth>>

/**
 * Everything a transaction can be filed into, across both members — leaves only,
 * each with its full path (`"Food › Groceries"`), since both people can have a "Gas".
 */
export async function fileableLeaves(householdId: string) {
  const nodes = await prisma.budgetNode.findMany({
    where: { householdId },
    select: { id: true, label: true, parentId: true, ownerId: true, isSavings: true },
    orderBy: { position: 'asc' },
  })
  return budgetLeaves(nodes)
}

/** `budgetMonth` for the viewer's household, gated. */
export async function getBudgetMonth(args: { year: number; month: number; ownerId: string }) {
  const { householdId } = await requireHousehold()
  return budgetMonth(householdId, args)
}

/** A node and its descendants — the rows a delete would actually take with it. */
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

/** One source row, with the month override already resolved into `budget`. */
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

/** Where the copy lands, and which month's figures it carries. */
interface CopyTarget {
  householdId: string
  ownerId: string
  year: number
  month: number
}

/**
 * Nested create data for a node and everything under it.
 *
 * Spelled out rather than borrowed from Prisma's generated input types: the
 * recursion needs a return annotation, and this one says what the shape is
 * without dragging three `…UncheckedCreateWithout…Input` names into the file.
 */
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

// Contribution history is not copied — only the tree shape and this month's
// amounts. Later months stay $0 until copied or typed.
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

/**
 * Add a group (no parent), a category (parent is a group) or a line item
 * (parent is a category). Depth stops at two: past that the ledger stops
 * being a ledger and starts being a filesystem.
 */
export async function addBudgetNode(
  householdId: string,
  { ownerId, parentId, label, icon }: { ownerId: string; parentId?: string | null; label: string; icon: string }
): Promise<void> {
  const name = label.trim()
  if (!name) throw new UserFacingError('Give it a name')
  await assertMember(householdId, ownerId)

  if (parentId != null) {
    // Depth is measured through the grandparent: a parent that already has
    // one is a line item, and a child of it would be the third level.
    const parent = await prisma.budgetNode.findFirst({
      where: { id: parentId, householdId, ownerId },
      select: { parent: { select: { parentId: true } } },
    })
    if (!parent) throw new UserFacingError('Budget not found')
    if (parent.parent?.parentId != null) {
      throw new UserFacingError("Line items can't have their own line items")
    }
  }

  // Append: the new row lands at the bottom of its list, where the person
  // adding it is already looking.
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

/**
 * Deletes the node and everything under it.
 *
 * The split check covers the whole subtree, not just this node: children
 * cascade, so a filed grandchild would otherwise fail at the database as a
 * foreign-key violation and reach the client as "Unexpected error."
 */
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

/**
 * Set a node's budget for one month.
 *
 * Writes only the month row. Later months stay $0 until copied or typed.
 */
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

/** Pass null to clear the limit, which makes it an ordinary node again. */
export async function setNodeAnnualLimit(
  householdId: string,
  { id, annualLimit }: { id: string; annualLimit?: number | null }
): Promise<void> {
  if (annualLimit != null && annualLimit < 0) throw new UserFacingError('A limit cannot be negative')

  const { count } = await prisma.budgetNode.updateMany({
    where: { id, householdId },
    // A zero limit would render a bar that is always full; treat it as "none".
    data: { annualLimit: annualLimit ? annualLimit : null },
  })
  if (count === 0) throw new UserFacingError('Budget not found')
}

/**
 * Pass null to clear the target, dropping the node out of "Goals" back to a
 * plain accruing fund. Only meaningful on a fund that already accrues —
 * a resetting category has no balance to draw a bar against.
 */
export async function setNodeGoal(
  householdId: string,
  { id, target }: { id: string; target?: number | null }
): Promise<void> {
  if (target != null && target < 0) throw new UserFacingError('A goal cannot be negative')

  const nodes = await prisma.budgetNode.findMany({
    where: { householdId },
    select: { id: true, parentId: true, isSavings: true, rollsOver: true },
  })
  const node = nodes.find((n) => n.id === id)
  if (!node) throw new UserFacingError('Budget not found')
  if (nodes.some((n) => n.parentId === id)) {
    throw new UserFacingError('This is calculated from its line items')
  }
  if (!node.rollsOver && !savingsNodeIds(nodes).has(id)) {
    throw new UserFacingError('Only a savings or rollover fund can have a goal')
  }

  // A zero target would render a bar that is always full; treat it as "none".
  await prisma.budgetNode.updateMany({ where: { id, householdId }, data: { goalTarget: target || null } })
}

/**
 * A savings node's transfer for one month — the number the YTD bar sums.
 *
 * A transfer is a fact about that month, not a standing figure.
 */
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

/**
 * Flip whether a node (and everything under it) is a savings subtree.
 *
 * Turning it on is blocked while transactions are filed under it: the subtree
 * drops out of `budgetLeaves` the moment this is set, and that spend would
 * otherwise vanish from the ledger with no way to see it again.
 */
export async function setNodeSavings(
  householdId: string,
  { id, isSavings }: { id: string; isSavings: boolean }
): Promise<void> {
  const exists = await prisma.budgetNode.count({ where: { id, householdId } })
  if (exists === 0) throw new UserFacingError('Budget not found')

  if (isSavings) {
    const ids = await subtreeIds(householdId, id)
    const filed = await prisma.transactionSplit.count({ where: { budgetId: { in: ids } } })
    if (filed > 0) {
      throw new UserFacingError(
        `${filed} transaction${filed === 1 ? '' : 's'} still filed under this — refile them first`
      )
    }
  }

  await prisma.budgetNode.updateMany({ where: { id, householdId }, data: { isSavings } })
}

/**
 * Flip whether unspent budget on a node carries forward instead of
 * evaporating at month end. Refused inside a savings subtree — that already
 * accrues via `contributed`/`annualLimit`, and the two accruals together
 * would be nonsense.
 */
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

/**
 * Move a slice of a month's unspent leftover into one or more accruing funds,
 * as a one-time deposit (`BudgetNodeMonth.swept`) — never a rewrite of the
 * source categories' own budget or spend, so a swept month's history stays
 * exactly what it was.
 *
 * No source id: the pool is every non-accruing leaf's unspent for the month
 * (`monthLeftover`), the same figure the Goals card's footer shows. Only an
 * accruing node (`isSavings` or `rollsOver`) can be a target — see the
 * rollover-invariant note on `bankedBalances` for why the two pools never mix.
 */
export async function sweepUnspent(
  householdId: string,
  { ownerId, year, month, allocations }: { ownerId: string; year: number; month: number; allocations: readonly { nodeId: string; amount: number }[] }
): Promise<void> {
  if (month < 1 || month > 12) throw new UserFacingError('That month does not exist')
  if (allocations.length === 0) throw new UserFacingError('Choose at least one fund')
  if (allocations.some((a) => a.amount <= 0)) throw new UserFacingError('Amounts must be positive')
  await assertMember(householdId, ownerId)

  const nodes = await prisma.budgetNode.findMany({
    where: { householdId, ownerId },
    include: { months: { where: { year, month } } },
  })
  if (nodes.length === 0) throw new UserFacingError('Budget not found')

  const savings = savingsNodeIds(nodes)
  const accruing = new Set(nodes.filter((n) => n.rollsOver || savings.has(n.id)).map((n) => n.id))
  for (const a of allocations) {
    if (!accruing.has(a.nodeId)) throw new UserFacingError('That fund cannot hold a balance')
  }

  const [spendRows, alreadySwept, existingRows] = await Promise.all([
    prisma.transactionSplit.groupBy({
      by: ['budgetId'],
      _sum: { amount: true },
      where: { budget: { householdId, ownerId }, transaction: { date: monthRange({ year, month }) } },
    }),
    prisma.budgetNodeMonth.aggregate({
      _sum: { swept: true },
      where: { node: { householdId, ownerId }, year, month },
    }),
    prisma.budgetNodeMonth.findMany({
      where: { nodeId: { in: allocations.map((a) => a.nodeId) }, year, month },
      select: { nodeId: true, swept: true },
    }),
  ])
  const spentBy = new Map(spendRows.map((row) => [row.budgetId, row._sum.amount?.toNumber() ?? 0]))
  const leftoverNodes = nodes.map((n) => ({
    id: n.id,
    parentId: n.parentId,
    budget: n.months[0]?.budget?.toNumber() ?? 0,
    spent: spentBy.get(n.id) ?? 0,
    isSavings: savings.has(n.id),
    rollsOver: n.rollsOver,
  }))
  const pool = monthLeftover(leftoverNodes, alreadySwept._sum.swept?.toNumber() ?? 0)

  const requested = roundCents(sumMoney(allocations, (a) => a.amount))
  if (requested > pool + 0.001) {
    throw new UserFacingError(`Only $${pool.toFixed(2)} is unswept this month`)
  }

  const existingSweptBy = new Map(existingRows.map((r) => [r.nodeId, r.swept?.toNumber() ?? 0]))
  // ponytail: read-then-write, not a row lock — two confirms in the same
  // instant could double-count. A two-person household won't race itself;
  // move to a serializable transaction if that ever changes.
  await prisma.$transaction(
    allocations.map((a) => {
      const swept = roundCents((existingSweptBy.get(a.nodeId) ?? 0) + a.amount)
      return prisma.budgetNodeMonth.upsert({
        where: { nodeId_year_month: { nodeId: a.nodeId, year, month } },
        create: { nodeId: a.nodeId, year, month, swept },
        update: { swept },
      })
    })
  )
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

/**
 * Replace one person's budget with a copy of the other's, for one month.
 *
 * Wholesale, not a merge. Nodes have no cross-owner identity — no shared key,
 * and labels are not unique — so pairing the two trees up would be guesswork.
 * The target tree is dropped and rebuilt from the source, which also makes the
 * result exactly the tree the person was looking at when they hit copy.
 *
 * Income is left alone: it has no month dimension, and "copy this month" has
 * no meaning for a standing figure.
 */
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

  // Index by parent. Amount is this month's override, or $0.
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

    // Splits are Restrict, so they go first — and by transaction, not by
    // node. A shared cost is one transaction split across both trees, and
    // deleting only this side's share would leave the survivors summing to
    // less than the transaction. Unfiling the whole thing is a valid state;
    // half-filing is not.
    const filed = await tx.transactionSplit.findMany({
      where: { budgetId: { in: old.map((node) => node.id) } },
      select: { transactionId: true },
    })
    await tx.transactionSplit.deleteMany({
      where: { transactionId: { in: [...new Set(filed.map((split) => split.transactionId))] } },
    })

    // Children and month overrides cascade with their node.
    await tx.budgetNode.deleteMany({ where: { householdId, ownerId: toOwnerId } })

    for (const root of byParent.get(null) ?? []) {
      await tx.budgetNode.create({
        data: copyNode(root, byParent, { householdId, ownerId: toOwnerId, year, month }),
      })
    }
  })
}

/**
 * Copy last month's budget amounts onto this month, for one person.
 *
 * Tree shape is shared across months, so this is just the numbers. Income and
 * savings contributions stay put.
 */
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
