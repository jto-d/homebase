import type { Prisma } from '@prisma/client'
import { UserFacingError } from './errors'

export interface MonthSel {
  year: number
  month: number
}

export function monthRange({ year, month }: MonthSel): { gte: Date; lt: Date } {
  return {
    gte: new Date(Date.UTC(year, month - 1, 1)),
    lt: new Date(Date.UTC(year, month, 1)),
  }
}

export function parseDateOnly(input: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    throw new UserFacingError('Date must look like 2026-08-09')
  }
  const date = new Date(`${input}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime())) throw new UserFacingError('That date does not exist')
  return date
}

export function monthOrdinal({ year, month }: MonthSel): number {
  return year * 12 + (month - 1)
}

export function yearToMonthRange({ year, month }: MonthSel): { gte: Date; lt: Date } {
  return {
    gte: new Date(Date.UTC(year, 0, 1)),
    lt: new Date(Date.UTC(year, month, 1)),
  }
}

export function toCents(amount: number): number {
  return Math.round(amount * 100)
}

export function roundCents(amount: number): number {
  return Math.round(amount * 100) / 100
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
  rollsOver: boolean
  spent: number
  ytd: number
  carried: number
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
    node.carried = roundCents(node.carried + sumMoney(node.children, (c) => c.carried))
    return node
  }

  roots.sort((a, b) => a.position - b.position)
  roots.forEach(rollUp)
  return roots
}

export interface BudgetTotals {
  income: number
  incomeCount: number
  budgeted: number
  spent: number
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
    incomeCount: income.length,
    budgeted,
    spent,
    savings,
    spendingRemaining: roundCents(budgeted - savings - (spent - savingsSpent)),
    surplus: roundCents(total - budgeted),
  }
}

export interface BudgetPace {
  leftToSpend: number
  daysLeft: number
  perDay: number
  monthFraction: number
  overspent: number
}

export function budgetPace(totals: BudgetTotals, sel: MonthSel, now: Date = new Date()): BudgetPace {
  const leftToSpend = roundCents(totals.budgeted - totals.spent)
  const daysInMonth = new Date(Date.UTC(sel.year, sel.month, 0)).getUTCDate()
  const nowOrdinal = now.getFullYear() * 12 + now.getMonth()
  const selOrdinal = sel.year * 12 + (sel.month - 1)

  let elapsed: number
  let daysLeft: number
  if (selOrdinal < nowOrdinal) {
    elapsed = daysInMonth
    daysLeft = 0
  } else if (selOrdinal > nowOrdinal) {
    elapsed = 0
    daysLeft = daysInMonth
  } else {
    elapsed = now.getDate()
    daysLeft = daysInMonth - elapsed + 1
  }

  const monthFraction = elapsed / daysInMonth
  return {
    leftToSpend,
    daysLeft,
    perDay: leftToSpend / Math.max(1, daysLeft),
    monthFraction,
    overspent: Math.max(0, roundCents(totals.spent - totals.budgeted * monthFraction)),
  }
}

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

const RENT = /\b(rent)\b/i

export function rentNodeIds(nodes: readonly { id: string; parentId: string | null; label: string }[]): Set<string> {
  return inheritedIds(nodes, (n) => RENT.test(n.label))
}

function inheritedIds<T extends { id: string; parentId: string | null }>(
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

export function budgetLeaves(
  nodes: readonly { id: string; label: string; parentId: string | null; ownerId: string; isSavings: boolean }[]
): BudgetLeaf[] {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const hasChildren = new Set(nodes.map((n) => n.parentId).filter((id) => id != null))
  const savings = savingsNodeIds(nodes)

  const path = (id: string): string => {
    const parts: string[] = []
    for (let node = byId.get(id), hops = 0; node && hops < 8; hops++) {
      parts.unshift(node.label)
      node = node.parentId != null ? byId.get(node.parentId) : undefined
    }
    return parts.join(' › ')
  }

  return nodes
    .filter((node) => !hasChildren.has(node.id) && !savings.has(node.id))
    .map((node) => ({ id: node.id, label: node.label, path: path(node.id), ownerId: node.ownerId }))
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
          ? `Splits are $${diff.toFixed(2)} short of the transaction total`
          : `Splits are $${Math.abs(diff).toFixed(2)} over the transaction total`,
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

export function monthFromParams(params: Record<string, string | string[] | undefined>): MonthSel {
  const year = Number(params.year)
  const month = Number(params.month)
  if (Number.isInteger(year) && Number.isInteger(month) && year >= 2000 && year < 2100 && month >= 1 && month <= 12) {
    return { year, month }
  }
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}
