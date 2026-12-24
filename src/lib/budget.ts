import type { Prisma } from '@prisma/client'
import { currentMonth, monthOrdinal, type MonthSel } from './date'
import { fmtMoney } from './format'

export function toCents(amount: number): number {
  return Math.round(amount * 100)
}

export function roundCents(amount: number): number {
  return Math.round(amount * 100) / 100
}

export function parseMoney(typed: string): number | null {
  const cleaned = typed.replace(/[$,\s]/g, '')
  return /^(\d+\.?\d*|\.\d+)$/.test(cleaned) ? roundCents(Number(cleaned)) : null
}

export function sumMoney<T>(items: readonly T[], of: (item: T) => number): number {
  return items.reduce((cents, item) => cents + toCents(of(item)), 0) / 100
}

export interface BudgetNodeData {
  id: string
  parentId: string | null
  label: string
  icon: string
  position: number
  budget: number
  annualLimit: number | null
  isSavings: boolean
  spent: number
  ytd: number
}

export interface BudgetTreeNode extends BudgetNodeData {
  children: BudgetTreeNode[]
}

export function buildBudgetTree(nodes: readonly BudgetNodeData[]): BudgetTreeNode[] {
  const byId = new Map<string, BudgetTreeNode>(nodes.map((n) => [n.id, { ...n, children: [] }]))
  const roots: BudgetTreeNode[] = []

  for (const node of byId.values()) {
    const parent = node.parentId != null ? byId.get(node.parentId) : undefined
    if (parent) parent.children.push(node)
    else roots.push(node)
  }

  const rollUp = (node: BudgetTreeNode): BudgetTreeNode => {
    node.children.sort((a, b) => a.position - b.position)
    node.children.forEach(rollUp)
    if (node.children.length > 0) node.budget = sumMoney(node.children, (c) => c.budget)
    node.spent = roundCents(node.spent + sumMoney(node.children, (c) => c.spent))
    node.ytd = roundCents(node.ytd + sumMoney(node.children, (c) => c.ytd))
    return node
  }

  roots.sort((a, b) => a.position - b.position)
  roots.forEach(rollUp)
  return roots
}

export interface BudgetTotals {
  income: number
  budgeted: number
  savings: number
  spendingRemaining: number
  surplus: number
}

export function budgetTotals(
  roots: readonly BudgetTreeNode[],
  income: readonly { amount: number }[]
): BudgetTotals {
  const total = sumMoney(income, (i) => i.amount)
  const budgeted = sumMoney(roots, (r) => r.budget)
  const spent = sumMoney(roots, (r) => r.spent)
  const savingsSum = (nodes: readonly BudgetTreeNode[], of: (n: BudgetTreeNode) => number): number =>
    sumMoney(nodes, (n) => (n.isSavings ? of(n) : savingsSum(n.children, of)))
  const savings = savingsSum(roots, (n) => n.budget)
  const savingsSpent = savingsSum(roots, (n) => n.spent)
  return {
    income: total,
    budgeted,
    savings,
    spendingRemaining: roundCents(budgeted - savings - (spent - savingsSpent)),
    surplus: roundCents(total - budgeted),
  }
}

export const PATH_SEPARATOR = ' › '

export interface BudgetLeaf {
  id: string
  label: string
  path: string
  ownerId: string
}

export function savingsNodeIds(
  nodes: readonly { id: string; parentId: string | null; isSavings: boolean }[]
): Set<string> {
  return inheritedIds(nodes, (n) => n.isSavings)
}

export function inheritedIds<T extends { id: string; parentId: string | null }>(
  nodes: readonly T[],
  test: (node: T) => boolean
): Set<string> {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const result = new Set<string>()
  for (const start of nodes) {
    for (let node = byId.get(start.id), hops = 0; node && hops < 8; hops++) {
      if (test(node)) {
        result.add(start.id)
        break
      }
      node = node.parentId != null ? byId.get(node.parentId) : undefined
    }
  }
  return result
}

export function nodePaths(
  nodes: readonly { id: string; label: string; parentId: string | null }[]
): Map<string, string> {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  return new Map(
    nodes.map(({ id }) => {
      const parts: string[] = []
      for (let node = byId.get(id), hops = 0; node && hops < 8; hops++) {
        parts.unshift(node.label)
        node = node.parentId != null ? byId.get(node.parentId) : undefined
      }
      return [id, parts.join(PATH_SEPARATOR)]
    })
  )
}

export function budgetLeaves(
  nodes: readonly { id: string; label: string; parentId: string | null; ownerId: string; isSavings: boolean }[]
): BudgetLeaf[] {
  const paths = nodePaths(nodes)
  const hasChildren = new Set(nodes.map((n) => n.parentId).filter((id) => id != null))
  const savings = savingsNodeIds(nodes)

  return nodes
    .filter((node) => !hasChildren.has(node.id) && !savings.has(node.id))
    .map((node) => ({ id: node.id, label: node.label, path: paths.get(node.id)!, ownerId: node.ownerId }))
    .sort((a, b) => a.path.localeCompare(b.path))
}

export interface SplitInput {
  budgetId: string
  amount: number
}

export function shareCents(amount: number, percent: number): number {
  return Math.floor((toCents(amount) * percent) / 100 + 1e-6)
}

export type SplitsDecision = { ok: true } | { ok: false; error: string }

export function validateSplits(amount: number, splits: readonly SplitInput[]): SplitsDecision {
  if (splits.length === 0) return { ok: true }

  if (splits.some((s) => s.amount <= 0)) {
    return { ok: false, error: 'Every split must be more than $0' }
  }

  const budgetIds = new Set(splits.map((s) => s.budgetId))
  if (budgetIds.size !== splits.length) {
    return { ok: false, error: 'Each budget can only appear once in a split' }
  }

  const total = splits.reduce((sum, s) => sum + toCents(s.amount), 0)
  const target = toCents(amount)
  if (total !== target) {
    const diff = (target - total) / 100
    return {
      ok: false,
      error:
        diff > 0
          ? `Splits are ${fmtMoney(diff)} short of the transaction total`
          : `Splits are ${fmtMoney(Math.abs(diff))} over the transaction total`,
    }
  }

  return { ok: true }
}

export function scaleSplits(
  oldAmount: number,
  newAmount: number,
  splits: readonly SplitInput[]
): SplitInput[] {
  if (splits.length === 0) return []
  if (splits.length === 1) return [{ budgetId: splits[0]!.budgetId, amount: roundCents(newAmount) }]

  const oldCents = toCents(oldAmount)
  const newCents = toCents(newAmount)
  let remaining = newCents
  return splits.map((s, i) => {
    if (i === splits.length - 1) return { budgetId: s.budgetId, amount: remaining / 100 }
    const share = oldCents === 0 ? 0 : Math.round(toCents(s.amount) * newCents / oldCents)
    remaining -= share
    return { budgetId: s.budgetId, amount: share / 100 }
  })
}

export async function replaceSplits(
  tx: Prisma.TransactionClient,
  transactionId: string,
  splits: readonly SplitInput[]
): Promise<void> {
  await tx.transactionSplit.deleteMany({ where: { transactionId } })
  if (splits.length === 0) return
  await tx.transactionSplit.createMany({
    data: splits.map((s) => ({ transactionId, budgetId: s.budgetId, amount: s.amount })),
  })
}

export async function moveToFirstChild(tx: Prisma.TransactionClient, parentId: string, childId: string): Promise<void> {
  const parent = await tx.budgetNode.findUniqueOrThrow({
    where: { id: parentId },
    select: {
      parentId: true,
      annualLimit: true,
      months: { select: { year: true, month: true, budget: true, contributed: true } },
    },
  })
  await tx.budgetNodeMonth.createMany({ data: parent.months.map((m) => ({ ...m, nodeId: childId })) })
  await tx.budgetNodeMonth.updateMany({ where: { nodeId: parentId }, data: { contributed: null } })
  if (parent.parentId == null) return
  await tx.budgetNode.update({ where: { id: childId }, data: { annualLimit: parent.annualLimit } })
  await tx.budgetNode.update({ where: { id: parentId }, data: { annualLimit: null } })
}

export async function returnToParent(tx: Prisma.TransactionClient, parentId: string, childId: string): Promise<void> {
  const select = {
    annualLimit: true,
    months: { select: { year: true, month: true, budget: true, contributed: true } },
  } satisfies Prisma.BudgetNodeSelect
  const parent = await tx.budgetNode.findUniqueOrThrow({ where: { id: parentId }, select })
  const child = await tx.budgetNode.findUniqueOrThrow({ where: { id: childId }, select })

  const rows = new Map<number, Omit<Prisma.BudgetNodeMonthCreateManyInput, 'nodeId'>>()
  for (const m of parent.months) if (m.contributed != null) rows.set(monthOrdinal(m), { ...m, budget: null })
  for (const m of child.months) {
    const own = parent.months.find((p) => p.contributed != null && monthOrdinal(p) === monthOrdinal(m))
    const contributed = own ? sumMoney([own, m], (r) => r.contributed?.toNumber() ?? 0) : m.contributed
    rows.set(monthOrdinal(m), { ...m, contributed })
  }

  await tx.budgetNodeMonth.deleteMany({ where: { nodeId: parentId } })
  await tx.budgetNodeMonth.createMany({ data: [...rows.values()].map((m) => ({ ...m, nodeId: parentId })) })
  await tx.budgetNode.update({ where: { id: parentId }, data: { annualLimit: child.annualLimit ?? parent.annualLimit } })
}

export async function matchBudgetLines(
  tx: Prisma.TransactionClient,
  householdId: string,
  newOwnerId?: string
): Promise<void> {
  const nodes = await tx.budgetNode.findMany({
    where: { householdId },
    orderBy: { position: 'asc' },
  })
  const paths = nodePaths(nodes)
  const depth = (id: string) => paths.get(id)!.split(PATH_SEPARATOR).length
  const owners = new Set([...nodes.map((n) => n.ownerId), ...(newOwnerId ? [newOwnerId] : [])])
  const key = (ownerId: string, id: string) => `${ownerId}:${paths.get(id)}`
  const parents = new Set(nodes.map((n) => n.parentId))
  const lines = new Map(nodes.map((n) => [key(n.ownerId, n.id), { id: n.id, childless: !parents.has(n.id) }]))

  const added: Prisma.BudgetNodeCreateManyInput[] = []
  const firstChildren: { parentId: string; childId: string }[] = []
  for (const node of nodes.toSorted((a, b) => depth(a.id) - depth(b.id))) {
    for (const ownerId of owners) {
      if (lines.has(key(ownerId, node.id))) continue
      const parent = node.parentId != null ? lines.get(key(ownerId, node.parentId))! : null
      const id = crypto.randomUUID()
      added.push({
        id,
        householdId,
        ownerId,
        parentId: parent?.id ?? null,
        label: node.label,
        icon: node.icon,
        position: node.position,
        annualLimit: node.annualLimit,
        isSavings: node.isSavings,
      })
      if (parent?.childless) {
        parent.childless = false
        firstChildren.push({ parentId: parent.id, childId: id })
      }
      lines.set(key(ownerId, node.id), { id, childless: false })
    }
  }

  if (added.length === 0) return
  await tx.budgetNode.createMany({ data: added })
  for (const { parentId, childId } of firstChildren) await moveToFirstChild(tx, parentId, childId)
}

export function monthFromParams(params: Record<string, string | string[] | undefined>): MonthSel {
  const year = Number(params.year)
  const month = Number(params.month)
  if (Number.isInteger(year) && Number.isInteger(month) && year >= 2000 && year < 2100 && month >= 1 && month <= 12) {
    return { year, month }
  }
  return currentMonth()
}
