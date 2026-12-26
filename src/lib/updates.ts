import type { Card } from '@/server/cards'
import { budgetTotals, buildBudgetTree, roundCents, sumMoney, type BudgetNodeData } from './budget'
import { closeMonth, isOver, leavesOf, leftOf, story, type Waiting } from './closing'
import { addDays, addMonths, dayOf, daysBetween, daysInMonth, daysSinceMonday, monthOf, monthOrdinal, shiftMonths, type MonthSel } from './date'
import { kindsOfLine } from './lineKinds'
import { listPerks } from './perkList'
import { isInvolved, shareOf, trackSubscriptions, type SubscriptionData } from './subscriptions'

export interface Spend {
  day: string
  merchant: string
  budgetId: string
  amount: number
}

export interface Payment {
  day: string
  merchant: string
  amount: number
}

export interface Purchase {
  day: string
  line: string
}

export interface TypedAccount {
  id: string
  name: string
  balance: number
  checked: string
}

export interface MonthData extends MonthSel {
  nodes: BudgetNodeData[]
  income: { amount: number }[]
  dailySpend: number[]
  waiting: Waiting
}

export interface Facts {
  months: MonthData[]
  spending: Spend[]
  payments: Payment[]
  purchases: Purchase[]
  cards: Card[]
  accounts: TypedAccount[]
  ownerId: string
  subscriptions: SubscriptionData
}

const HISTORY_MONTHS = 3
const PAYMENT_MONTHS = 6
export const FACT_MONTHS = PAYMENT_MONTHS + 1

export const CLOSE_UNTIL_DAY = 14
const WEEK_SHOWN_DAYS = 3
const HIGH_FROM_DAY = 8
const HIGH_BY = 50
const HIGH_SHARE = 0.25
const PRICE_SHOWN_DAYS = 14
const PRICE_SAME_MONTHS = 3
export const BALANCE_OLD_DAYS = 30
const RENEWAL_DAYS = 5
const CREDIT_DAYS = 7
const CREDIT_HABIT_MONTHS = 3

const spent = (list: readonly { amount: number }[]) => sumMoney(list, (s) => s.amount)
const sameMonth = (a: MonthSel, b: MonthSel) => monthOrdinal(a) === monthOrdinal(b)
const inMonth = (month: MonthSel) => (s: { day: string }) => sameMonth(monthOf(s.day), month)

function pastMonths(spending: readonly Spend[], month: MonthSel): MonthSel[] {
  if (spending.length === 0) return []
  const first = spending.reduce((min, s) => (s.day < min ? s.day : min), spending[0]!.day)
  const start = monthOrdinal(monthOf(first)) + (dayOf(first) <= 5 ? 0 : 1)
  return Array.from({ length: HISTORY_MONTHS }, (_, i) => addMonths(month, -1 - i)).filter((m) => monthOrdinal(m) >= start)
}

const chargeKey = (s: Spend) => `${s.budgetId}:${s.merchant.toLowerCase()}`

function paidMonthlyBills(spending: readonly Spend[], past: readonly MonthSel[], month: MonthSel): Set<string> {
  const byKey = Map.groupBy(spending, chargeKey)
  const count = (list: readonly Spend[], m: MonthSel) => list.filter(inMonth(m)).length
  return new Set([...byKey].filter(([, list]) => count(list, month) > 0 && past.every((m) => count(list, m) === 1)).map(([key]) => key))
}

function monthPace({ months, spending }: Facts, today: string) {
  const month = monthOf(today)
  const data = months.find((m) => sameMonth(m, month))
  if (!data) return null
  const roots = buildBudgetTree(data.nodes)
  const totals = budgetTotals(roots, data.income)
  const planned = roundCents(totals.budgeted - totals.savings)
  if (totals.empty || planned <= 0) return null

  const day = dayOf(today)
  const length = daysInMonth(month)
  const past = pastMonths(spending, month)
  const started = new Set(spending.filter(inMonth(month)).map((s) => s.budgetId))
  const paid = paidMonthlyBills(spending, past, month)
  const stillToCome = spending.filter(
    (s) => past.some((m) => inMonth(m)(s)) && !paid.has(chargeKey(s)) && (dayOf(s.day) > day || !started.has(s.budgetId))
  )
  const left = totals.spendingRemaining
  return {
    kind: 'pace' as const,
    id: 'pace',
    month,
    planned,
    spent: roundCents(planned - left),
    left,
    daily: data.dailySpend.slice(0, day),
    monthGone: day / length,
    daysLeft: length - day + 1,
    ending: past.length < 2 ? null : roundCents(left - spent(stillToCome) / past.length),
    basedOn: past.length,
    over: roots
      .flatMap(leavesOf)
      .filter(isOver)
      .map((n) => ({ label: n.label, by: -leftOf(n) })),
  }
}

function lastMonth({ months }: Facts, today: string) {
  if (dayOf(today) > CLOSE_UNTIL_DAY) return null
  const month = addMonths(monthOf(today), -1)
  const data = months.find((m) => sameMonth(m, month))
  const close = data && closeMonth(buildBudgetTree(data.nodes), data.income, data.waiting)
  if (!close || (close.moves.length === 0 && close.waiting.count === 0)) return null
  return {
    kind: 'close' as const,
    id: 'close',
    month,
    result: close.result,
    toMove: close.waiting.count > 0 ? 0 : close.toMove,
    story: story(close),
    moves: close.moves.map(({ line, amount }) => ({ id: line.id, label: line.label, before: line.spent, after: roundCents(line.spent + amount) })),
  }
}

function lastWeek({ spending }: Facts, today: string) {
  const sinceMonday = daysSinceMonday(today)
  if (sinceMonday >= WEEK_SHOWN_DAYS) return null
  const from = addDays(today, -sinceMonday - 7)
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i))
  const week = spending.filter((s) => days.includes(s.day))
  if (spent(week) < 1) return null

  const weekBefore = addDays(from, -7)
  const known = spending.some((s) => s.day < weekBefore)
  return {
    kind: 'week' as const,
    id: 'week',
    from,
    to: days[6]!,
    total: spent(week),
    before: known ? spent(spending.filter((s) => s.day >= weekBefore && s.day < from)) : null,
    days: days.map((day) => ({ day, amount: spent(week.filter((s) => s.day === day)) })),
    count: week.length,
    biggest: week.reduce((most, s) => (s.amount > most.amount ? s : most)),
  }
}

function runningHigh({ months, spending }: Facts, today: string) {
  const day = dayOf(today)
  const month = monthOf(today)
  const past = pastMonths(spending, month)
  const data = months.find((m) => sameMonth(m, month))
  if (!data || day < HIGH_FROM_DAY || past.length < 2) return null

  const byNow = (m: MonthSel, id: string) =>
    spending.filter((s) => s.budgetId === id && dayOf(s.day) <= day).filter(inMonth(m))
  const lines = buildBudgetTree(data.nodes)
    .flatMap(leavesOf)
    .filter((n) => !n.isSavings && n.children.length === 0 && !isOver(n))
    .map((n) => {
      const now = byNow(month, n.id)
      const before = past.flatMap((m) => byNow(m, n.id))
      return {
        label: n.label,
        spent: spent(now),
        usual: roundCents(spent(before) / past.length),
        count: now.length,
        usualCount: Math.round(before.length / past.length),
        left: leftOf(n),
      }
    })
    .filter((l) => l.count >= 2 && l.usual > 0 && l.spent - l.usual >= Math.max(HIGH_BY, l.usual * HIGH_SHARE))
    .sort((a, b) => b.spent - b.usual - (a.spent - a.usual))
  return lines[0] ? { kind: 'high' as const, id: 'high', month, ...lines[0] } : null
}

function priceRises({ payments }: Facts, today: string) {
  const byMerchant = Map.groupBy(payments, (p) => p.merchant.toLowerCase())
  return [...byMerchant].flatMap(([key, list]) => {
    const latest = list.reduce((last, p) => (p.day > last.day ? p : last))
    const age = daysBetween(latest.day, today)
    if (age < 0 || age > PRICE_SHOWN_DAYS) return []

    const month = monthOf(latest.day)
    const only = (m: MonthSel) => {
      const charges = list.filter(inMonth(m))
      return charges.length === 1 ? charges[0]!.amount : null
    }
    const was = only(addMonths(month, -1))
    if (was == null || only(month) == null || latest.amount <= was) return []
    let same = 1
    while (same < PAYMENT_MONTHS && only(addMonths(month, -1 - same)) === was) same++
    if (same < PRICE_SAME_MONTHS) return []
    return [{ kind: 'price' as const, id: `price:${key}`, merchant: latest.merchant, day: latest.day, now: latest.amount, was, same }]
  })
}

function oldBalances({ accounts }: Facts, today: string) {
  return accounts.flatMap(({ id, name, balance, checked }) => {
    const days = daysBetween(checked, today)
    return days < BALANCE_OLD_DAYS ? [] : [{ kind: 'balance' as const, id: `balance:${id}`, accountId: id, name, balance, checked, days }]
  })
}

function expiringCredits({ ownerId, cards, purchases }: Facts, today: string) {
  const since = shiftMonths(today, -CREDIT_HABIT_MONTHS)
  const bought = new Set(purchases.filter(({ day }) => day >= since && day <= today).flatMap(({ line }) => kindsOfLine(line)))
  const credits = listPerks(cards)
    .flatMap(({ id, card, terms, status: { state, left, nextUse, lastDay } }) => {
      if (card.ownerId !== ownerId || state !== 'available' || !left || !nextUse || !lastDay || !terms.brief) return []
      const days = daysBetween(today, lastDay)
      if (days > CREDIT_DAYS || !terms.kinds.some((kind) => bought.has(kind))) return []
      return [{ id, cardId: card.id, cardName: card.name, terms, left, nextUse, lastDay, days }]
    })
    .toSorted((a, b) => b.left - a.left)
  return credits.length === 0 ? null : { kind: 'credits' as const, id: 'credits', credits }
}

function renewals({ ownerId, subscriptions }: Facts, today: string) {
  return trackSubscriptions(subscriptions, today)
    .filter((s) => s.yearly && !s.cancelledOn && !s.late && isInvolved(s, ownerId))
    .map((s) => ({ s, days: daysBetween(today, s.next) }))
    .filter(({ days }) => days <= RENEWAL_DAYS)
    .sort((a, b) => a.days - b.days)
    .map(({ s, days }) => ({
      kind: 'renewal' as const,
      id: `renewal:${s.id}`,
      subscriptionId: s.id,
      name: s.name,
      day: s.next,
      days,
      price: s.price,
      partnerPercent: s.partnerPercent,
      share: s.price == null ? null : shareOf(s, ownerId),
    }))
}

export function updatesFor(facts: Facts, today: string) {
  return [
    expiringCredits(facts, today),
    ...renewals(facts, today),
    monthPace(facts, today),
    lastMonth(facts, today),
    ...priceRises(facts, today),
    runningHigh(facts, today),
    lastWeek(facts, today),
    ...oldBalances(facts, today),
  ].filter((u) => u != null)
}

export type Update = ReturnType<typeof updatesFor>[number]
export type ExpiringCredit = UpdateOf<'credits'>['credits'][number]
export type UpdateOf<K extends Update['kind']> = Extract<Update, { kind: K }>
