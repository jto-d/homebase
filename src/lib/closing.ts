import { budgetTotals, roundCents, sumMoney, type BudgetTreeNode } from './budget'
import { fmtDollars, plural } from './format'

export interface Waiting {
  count: number
  total: number
}

export const leftOf = (n: Pick<BudgetTreeNode, 'budget' | 'spent'>) => roundCents(n.budget - n.spent)
export const isOver = (n: BudgetTreeNode) => !n.isSavings && Math.round(leftOf(n)) < 0

export function leavesOf(n: BudgetTreeNode): BudgetTreeNode[] {
  const hasOwnCharges = !n.isSavings && roundCents(n.spent - sumMoney(n.children, (c) => c.spent)) !== 0
  return n.children.length === 0 || hasOwnCharges ? [n] : n.children.flatMap(leavesOf)
}

export function closeMonth(roots: BudgetTreeNode[], income: readonly { amount: number }[], waiting: Waiting) {
  const totals = budgetTotals(roots, income)
  if (totals.budgeted === 0) return null

  const lines = roots.flatMap(leavesOf).filter((n) => n.isSavings && n.parentId != null)
  const planned = roundCents(totals.budgeted - totals.savings)
  const result = totals.spendingRemaining
  const unbudgeted = totals.income > 0 ? totals.surplus : 0
  const extraMoved = sumMoney(lines, (l) => Math.max(0, l.spent - l.budget))
  const spare = roundCents(result + unbudgeted - extraMoved)

  const target = new Map(lines.map((l) => [l.id, Math.max(l.budget, l.spent)]))
  const cuts: BudgetTreeNode[] = []
  let short = Math.max(0, -spare)
  for (const l of lines.toReversed()) {
    const cut = Math.min(short, Math.max(0, roundCents(l.budget - l.spent)))
    if (cut <= 0) continue
    cuts.push(l)
    target.set(l.id, roundCents(l.budget - cut))
    short = roundCents(short - cut)
  }
  const emergency = (n: BudgetTreeNode) => /emergency/i.test(n.label)
  const inEmergency = (l: BudgetTreeNode) => roots.some((r) => r.children.some((c) => emergency(c) && c.children.includes(l)))
  const home = lines.find((l) => emergency(l) || inEmergency(l)) ?? lines.findLast((l) => l.annualLimit == null)
  if (spare > 0 && home) target.set(home.id, roundCents(target.get(home.id)! + spare))

  const moves = lines
    .map((line) => ({ line, to: target.get(line.id)!, amount: roundCents(target.get(line.id)! - line.spent) }))
    .filter((m) => Math.round(m.amount) > 0)

  return {
    planned,
    spent: roundCents(planned - result),
    result,
    unbudgeted,
    leftover: Math.max(0, roundCents(result + unbudgeted)),
    cut: sumMoney(cuts, (l) => l.budget - target.get(l.id)!),
    existing: Math.round(short) > 0 ? short : 0,
    unplaced: !home && Math.round(spare) > 0 ? spare : 0,
    cuts: cuts.map((line) => ({ line, to: target.get(line.id)! })),
    moves,
    toMove: sumMoney(moves, (m) => m.amount),
    waiting,
  }
}

export type Closing = NonNullable<ReturnType<typeof closeMonth>>

export function story({ result, leftover, moves, cuts, existing, unplaced, waiting }: Closing): string {
  const parts: string[] = []
  const over = Math.round(result) < 0
  if (over && leftover > 0) parts.push('Unbudgeted income covered it.')
  if (waiting.count > 0) {
    parts.push(`${plural(waiting.count, 'charge')} worth ${fmtDollars(waiting.total)} still ${waiting.count === 1 ? 'needs' : 'need'} review, so this can change.`)
    return parts.join(' ')
  }
  for (const { line, to } of cuts) {
    if (moves.some((m) => m.line === line)) continue
    parts.push(line.spent > 0 ? `${line.label} got ${fmtDollars(to)} instead of ${fmtDollars(line.budget)}.` : `Skip the ${fmtDollars(line.budget)} for ${line.label}.`)
  }
  for (const { line, amount } of moves) {
    const planned = Math.max(0, line.budget - line.spent)
    const cut = cuts.some((c) => c.line === line)
    const extra = amount - planned
    parts.push(
      cut
        ? `Move ${fmtDollars(amount)} to ${line.label} instead of ${fmtDollars(planned)}.`
        : planned > 0 && Math.round(extra) > 0
          ? `Move ${fmtDollars(amount)} to ${line.label}: ${fmtDollars(planned)} planned, ${fmtDollars(extra)} left over.`
          : planned > 0
            ? `Move ${fmtDollars(amount)} to ${line.label}, as planned.`
            : `Move ${fmtDollars(amount)}${line.spent > 0 ? ' more' : ''} to ${line.label}.`
    )
  }
  if (existing > 0) parts.push(`${cuts.length > 0 ? 'Another ' : ''}${fmtDollars(existing)} came from your existing money.`)
  if (unplaced > 0) parts.push(`${fmtDollars(unplaced)} is left over.`)
  else if (moves.length === 0 && cuts.length === 0 && existing === 0) parts.push('Nothing left to move.')
  return parts.join(' ')
}
