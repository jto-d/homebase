import { roundCents, shareCents, sumMoney } from './budget'
import { addDays, daysBetween, monthOf, monthOrdinal, moveMonths, type MonthSel } from './date'

export const SUBSCRIPTION_TYPES = [
  'Streaming',
  'Music',
  'Apps',
  'Fitness',
  'Travel',
  'Insurance',
  'Giving',
  'Memberships',
  'Other',
] as const

export type SubscriptionType = (typeof SUBSCRIPTION_TYPES)[number]

export const EVERYONE = 'everyone'
export const MAX_PRICE = 99_999_999

const EARLY_DAYS = 4
const LATE_DAYS = 10
const PRICE_CHANGE = 0.5
const CHANGE_SHOWN_DAYS = 365

export interface Subscription {
  id: string
  name: string
  type: string
  price: number | null
  yearly: boolean
  nextDate: string
  billDay: number
  partnerPercent: number
  names: string[]
  unseen: boolean
  cancelledOn: string | null
  ownerId: string | null
  payerId: string
}

export interface Charge {
  id: string
  merchant: string
  day: string
  amount: number
  ownerId: string | null
}

export interface SubscriptionData {
  subscriptions: Subscription[]
  charges: Charge[]
}

export interface TrackedSubscription extends Subscription {
  next: string
  last: Charge | null
  change: { from: number; day: string } | null
  late: boolean
  missing: boolean
}

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

export const firstWord = (name: string) => words(name)[0]

function isNamed(merchant: string, name: string): boolean {
  const wanted = words(name).join(' ')
  return wanted !== '' && ` ${words(merchant).join(' ')} `.includes(` ${wanted} `)
}

function track(sub: Subscription, charges: Charge[], taken: Set<string>, today: string): TrackedSubscription {
  const mine = charges.filter(
    (c) => (c.ownerId == null || sub.ownerId == null || c.ownerId === sub.ownerId) && sub.names.some((name) => isNamed(c.merchant, name))
  )
  const dueAt = (i: number) => moveMonths(sub.nextDate, i * (sub.yearly ? 12 : 1), sub.billDay)
  function take(due: string, price: number | null): Charge | undefined {
    const off = (c: Charge) => (price == null ? 0 : Math.abs(c.amount - price))
    const days = (c: Charge) => daysBetween(due, c.day)
    const best = mine
      .filter((c) => !taken.has(c.id) && days(c) >= -EARLY_DAYS && days(c) <= LATE_DAYS)
      .filter((c) => price == null || off(c) <= price * PRICE_CHANGE)
      .sort((a, b) => off(a) - off(b) || Math.abs(days(a)) - Math.abs(days(b)))[0]
    if (best) taken.add(best.id)
    return best
  }

  const paid: Charge[] = []
  let price = sub.price
  let at = 0
  const until = sub.cancelledOn ?? addDays(today, EARLY_DAYS)
  for (let i = 0; dueAt(i) <= until; i++) {
    const charge = take(dueAt(i), price)
    if (!charge) continue
    paid.push(charge)
    price = charge.amount
    at = i + 1
  }
  if (sub.unseen || sub.names.length === 0) while (dueAt(at) < today && !sub.cancelledOn) at++

  const oldest = mine.reduce((min, c) => (c.day < min ? c.day : min), sub.nextDate)
  let before = sub.price
  for (let i = -1; dueAt(i) >= addDays(oldest, -LATE_DAYS); i--) {
    const charge = take(dueAt(i), before)
    if (!charge) continue
    paid.unshift(charge)
    before = charge.amount
  }

  const last = paid.at(-1) ?? null
  const other = paid.findLastIndex((c) => c.amount !== last?.amount)
  const since = other < 0 ? null : paid[other + 1]!
  const next = dueAt(at)
  const late = sub.cancelledOn == null && next < today
  price ??= last?.amount ?? null
  return {
    ...sub,
    price,
    next,
    last,
    change:
      since && price === last?.amount && daysBetween(since.day, today) < CHANGE_SHOWN_DAYS
        ? { from: paid[other]!.amount, day: since.day }
        : null,
    late,
    missing: late && daysBetween(next, today) > LATE_DAYS,
  }
}

export function trackSubscriptions({ subscriptions, charges }: SubscriptionData, today: string): TrackedSubscription[] {
  const taken = new Set<string>()
  return subscriptions.map((s) => track(s, charges, taken, today))
}

export function nextFrom({ next, yearly, billDay }: TrackedSubscription, today: string): string {
  let i = 0
  const dueAt = () => moveMonths(next, i * (yearly ? 12 : 1), billDay)
  while (dueAt() < today) i++
  return dueAt()
}

type Shared = Pick<Subscription, 'price' | 'partnerPercent' | 'payerId' | 'ownerId'>

export function shareOf(sub: Shared, person: string): number {
  const price = sub.price ?? 0
  if (person === EVERYONE) return price
  const partner = shareCents(price, sub.partnerPercent) / 100
  return person === sub.payerId ? roundCents(price - partner) : partner
}

export const hasShare = (sub: Shared, person: string) =>
  person === EVERYONE || (person === sub.payerId ? sub.partnerPercent < 100 : sub.partnerPercent > 0)

export const isInvolved = (sub: Shared, person: string) => sub.ownerId == null || sub.ownerId === person || sub.partnerPercent > 0

export const yearlyShare = (sub: Shared & { yearly: boolean }, person: string) =>
  roundCents(shareOf(sub, person) * (sub.yearly ? 1 : 12))

export const yearlyTotal = (list: readonly TrackedSubscription[], person: string) => sumMoney(list, (s) => yearlyShare(s, person))

export function isDueIn({ yearly, next, last }: TrackedSubscription, month: MonthSel): boolean {
  const at = monthOrdinal(month)
  const first = monthOrdinal(monthOf(next))
  const paid = last ? monthOrdinal(monthOf(last.day)) : first
  return yearly ? at === paid || (at >= first && (at - first) % 12 === 0) : at >= Math.min(first, paid)
}

export function dayInMonth({ next, billDay }: TrackedSubscription, month: MonthSel): string {
  return moveMonths(next, monthOrdinal(month) - monthOrdinal(monthOf(next)), billDay)
}

export const monthTotal = (list: readonly TrackedSubscription[], person: string, month: MonthSel) =>
  sumMoney(list.filter((s) => isDueIn(s, month)), (s) => shareOf(s, person))
