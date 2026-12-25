import { toCents } from './budget'
import type { CatalogPerk } from './cardCatalog'
import { addDays, cycleAround, monthOf, shiftMonths } from './date'

export interface PerkUse {
  day: string
  amount: number
}

export interface PerkHistory {
  openedOn: string | null
  enrolledAt: string | null
  uses: readonly PerkUse[]
}

export type PerkState = 'available' | 'datesUnknown' | 'needsSetup' | 'used' | 'unavailable'

export interface PerkStatus {
  state: PerkState
  firstDay: string | null
  lastDay: string | null
  countedFrom: string | null
  amount: number | null
  left: number | null
  usesLeft: number | null
  nextUse: number | null
}

interface Cycle {
  firstDay: string | null
  lastDay: string | null
  countedFrom: string | null
}

const PERIOD_MONTHS = { MONTHLY: 1, QUARTERLY: 3, SEMI_ANNUAL: 6, ANNUAL: 12, QUADRENNIAL: 48 }
const CALENDAR_ANCHOR = '2000-01-01'

const later = (a: string | null, b: string | null | undefined) => (a && b ? (a > b ? a : b) : (a ?? b ?? null))
const earlier = (a: string | null, b: string | null | undefined) => (a && b ? (a < b ? a : b) : (a ?? b ?? null))

function resetCycle(perk: CatalogPerk, { openedOn, uses }: PerkHistory, today: string): Cycle {
  if (perk.reset === null) return { firstDay: null, lastDay: null, countedFrom: null }
  const months = PERIOD_MONTHS[perk.period]

  if (perk.reset === 'LAST_USE') {
    const lastUse = uses.map((u) => u.day).toSorted().at(-1)
    if (!lastUse) return { firstDay: null, lastDay: null, countedFrom: null }
    const again = shiftMonths(lastUse, months)
    return again > today
      ? { firstDay: lastUse, lastDay: addDays(again, -1), countedFrom: lastUse }
      : { firstDay: again, lastDay: null, countedFrom: again }
  }

  const anchor = perk.reset === 'CALENDAR' ? CALENDAR_ANCHOR : openedOn
  if (!anchor) return { firstDay: null, lastDay: null, countedFrom: addDays(shiftMonths(today, -months), 1) }
  const { start, end } = cycleAround(today, anchor, months)
  return { firstDay: start, lastDay: end, countedFrom: start }
}

function perkCycle(perk: CatalogPerk, history: PerkHistory, today: string): Cycle {
  const { firstDay, lastDay, countedFrom } = resetCycle(perk, history, today)
  return {
    firstDay: later(firstDay, perk.startsOn),
    lastDay: earlier(lastDay, perk.endsOn),
    countedFrom: later(countedFrom, perk.startsOn),
  }
}

function isOffered(perk: CatalogPerk, { enrolledAt, openedOn }: PerkHistory, today: string): boolean {
  if (perk.startsOn && today < perk.startsOn) return false
  if (perk.endsOn && today > perk.endsOn) return false
  if (!perk.setUpBetween) return true
  if (!enrolledAt) return !openedOn || openedOn <= perk.setUpBetween.to
  return enrolledAt >= perk.setUpBetween.from && enrolledAt <= perk.setUpBetween.to
}

function isSetUp(perk: CatalogPerk, enrolledAt: string | null, today: string): boolean {
  if (!perk.needs && !perk.setUpBetween && !perk.yearlyOptIn) return true
  if (!enrolledAt) return false
  return !perk.yearlyOptIn || monthOf(enrolledAt).year === monthOf(today).year
}

function whatIsLeft(perk: CatalogPerk, amountCents: number | null, uses: readonly PerkUse[], isDone: boolean) {
  const limit = perk.period === 'ONCE' ? 1 : (perk.uses ?? null)
  const usesLeft = limit === null ? null : isDone ? 0 : Math.max(0, limit - uses.length)
  if (amountCents === null) return { usesLeft, left: null, nextUse: null, isUsedUp: usesLeft === 0 }

  if (limit !== null && usesLeft !== null) {
    const share = Math.floor(amountCents / limit)
    return { usesLeft, left: share * usesLeft, nextUse: usesLeft > 0 ? share : 0, isUsedUp: usesLeft === 0 }
  }
  const left = Math.max(0, amountCents - uses.reduce((cents, u) => cents + Math.max(0, toCents(u.amount)), 0))
  return { usesLeft, left, nextUse: left, isUsedUp: left === 0 }
}

export function perkStatus(perk: CatalogPerk, history: PerkHistory, today: string): PerkStatus {
  const { enrolledAt, openedOn, uses } = history
  const amount = perk.amountByMonth?.[monthOf(today).month] ?? perk.amount

  if (!isOffered(perk, history, today)) {
    const none = amount === null ? null : 0
    return { state: 'unavailable', firstDay: null, lastDay: null, countedFrom: null, amount, left: none, usesLeft: 0, nextUse: none }
  }

  const { firstDay, lastDay, countedFrom } = perkCycle(perk, history, today)
  const counted = uses.filter((u) => (!countedFrom || u.day >= countedFrom) && (!lastDay || u.day <= lastDay))
  const isDone = perk.period === 'ONCE' && enrolledAt !== null
  const { left, usesLeft, nextUse, isUsedUp } = whatIsLeft(
    perk,
    amount === null ? null : toCents(amount),
    counted,
    isDone,
  )

  const state = (): PerkState => {
    if (isUsedUp) return 'used'
    if (!isSetUp(perk, enrolledAt, today)) return 'needsSetup'
    if (perk.reset === 'ANNIVERSARY' && !openedOn) return 'datesUnknown'
    return 'available'
  }

  return {
    state: state(),
    firstDay,
    lastDay,
    countedFrom,
    amount,
    left: left === null ? null : left / 100,
    usesLeft,
    nextUse: nextUse === null ? null : nextUse / 100,
  }
}

export function readPerk<Use extends PerkUse>(
  terms: CatalogPerk,
  history: Omit<PerkHistory, 'uses'> & { uses: Use[] },
  today: string
) {
  const status = perkStatus(terms, history, today)
  const uses = history.uses.filter(
    ({ day }) =>
      status.state !== 'unavailable' &&
      (!status.countedFrom || day >= status.countedFrom) &&
      (!status.lastDay || day <= status.lastDay)
  )
  return { terms, status, setUpOn: history.enrolledAt, uses }
}
