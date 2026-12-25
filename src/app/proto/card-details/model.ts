import { sumMoney } from '@/lib/budget'
import { setUpKey, type CatalogPerk } from '@/lib/cardCatalog'
import { addDays, cycleAround, daysBetween, shiftMonths } from '@/lib/date'
import { fmtDay, fmtDollars, fmtMoney, plural } from '@/lib/format'
import { perkStatus, type PerkStatus } from '@/lib/perks'
import { DAY, productOf, type CardState, type ProtoUse } from './data'

export interface Credit {
  terms: CatalogPerk
  status: PerkStatus
  setUpOn: string | null
  uses: ProtoUse[]
}

export interface SetUp {
  terms: CatalogPerk
  unlocks: CatalogPerk[]
}

export interface FeeYear {
  fee: number
  since: string | null
  until: string | null
  back: number
  uses: { terms: CatalogPerk; count: number; amount: number }[]
}

export interface CardView {
  state: CardState
  open: Credit[]
  setUps: SetUp[]
  done: Credit[]
  year: FeeYear
}

export interface Edits {
  onUse: (perk: Credit, amount: number) => void
  onSetUp: (perk: CatalogPerk, day: string) => void
  onOpened: (day: string) => void
}

const SOON_DAYS = 31

export const fmtCredit = (n: number) => (Number.isInteger(n) ? fmtDollars(n) : fmtMoney(n))

const EVERY = {
  MONTHLY: 'Every month',
  QUARTERLY: 'Every 3 months',
  SEMI_ANNUAL: 'Every 6 months',
  ANNUAL: 'Every year',
  QUADRENNIAL: 'Every 4 years',
  ONCE: 'Once',
}

export const howOften = ({ period }: CatalogPerk) => EVERY[period]

export function leftOf({ status, terms }: Credit): string {
  if (status.left !== null) return fmtCredit(status.left)
  return terms.uses && terms.uses > 1 ? `${status.usesLeft} left` : ''
}

export function progress({ terms, status }: Credit): string | undefined {
  if (status.left !== null && terms.uses && terms.uses > 1 && status.usesLeft !== null && status.usesLeft < terms.uses) return `${status.usesLeft} of ${terms.uses} left`
  if (status.amount !== null && status.left !== null && status.left < status.amount) return `${fmtCredit(status.amount - status.left)} of ${fmtCredit(status.amount)} used`
  return terms.period === 'ANNUAL' || terms.period === 'QUADRENNIAL' ? undefined : howOften(terms)
}

export function deadline({ status }: Credit): string {
  if (status.state === 'datesUnknown') return 'End date not known'
  if (!status.lastDay) return 'No end date'
  const days = daysBetween(DAY, status.lastDay)
  return days === 0 ? 'Ends today' : `Ends ${dayWithYear(status.lastDay)}`
}

export function dayWithYear(day: string): string {
  return Math.abs(daysBetween(DAY, day)) < 300 ? fmtDay(day) : `${fmtDay(day)}, ${day.split('-')[0]}`
}

export function whyDone({ terms, status, setUpOn }: Credit): string {
  if (terms.period === 'ONCE') return `On since ${dayWithYear(setUpOn!)}`
  return status.lastDay ? `Back ${dayWithYear(addDays(status.lastDay, 1))}` : 'Used'
}

export function unlocksText({ terms, unlocks }: SetUp): string {
  const [first] = unlocks
  if (!first) return terms.endsOn ? `Offer ends ${dayWithYear(terms.endsOn)}` : howOften(terms)
  if (first === terms) return `${terms.amount ? `${fmtCredit(terms.amount)}, ` : ''}${howOften(terms).toLowerCase()}`
  const total = fmtCredit(sumMoney(unlocks, (p) => p.amount ?? 0))
  return `Adds ${total} ${howOften(first).toLowerCase()}`
}

export const endsSoon = (day: string | null | undefined) => day != null && daysBetween(DAY, day) <= SOON_DAYS

export function daysLeft(day: string): string {
  const days = daysBetween(DAY, day)
  return days === 0 ? 'Today' : `${plural(days, 'day')} left`
}

const byDeadline = (a: Credit, b: Credit) =>
  (a.status.lastDay ?? '9999').localeCompare(b.status.lastDay ?? '9999') || (b.status.left ?? 0) - (a.status.left ?? 0)

export function byDate(open: Credit[]): { day: string | null; known: boolean; credits: Credit[] }[] {
  const groups = new Map<string, Credit[]>()
  for (const credit of open) {
    const key = credit.status.state === 'datesUnknown' ? 'unknown' : (credit.status.lastDay ?? 'never')
    groups.set(key, [...(groups.get(key) ?? []), credit])
  }
  return [...groups].map(([key, credits]) => ({
    day: key === 'unknown' || key === 'never' ? null : key,
    known: key !== 'unknown',
    credits,
  }))
}

export const groupTitle = (day: string | null, known: boolean) =>
  day ? `Use by ${dayWithYear(day)}` : known ? 'Use any time' : 'Use once a year'

const startsNow = ({ setUpBetween }: CatalogPerk) => !setUpBetween || (DAY >= setUpBetween.from && DAY <= setUpBetween.to)

function feeYear(state: CardState): FeeYear {
  const { annualFee, perks } = productOf(state)
  const cycle = state.openedOn ? cycleAround(DAY, state.openedOn, 12) : null
  const from = cycle?.start ?? addDays(shiftMonths(DAY, -12), 1)
  const recent = state.uses.filter((u) => u.day >= from && u.amount > 0)
  const uses = perks
    .map((terms) => {
      const own = recent.filter((u) => u.perkKey === terms.key)
      return { terms, count: own.length, amount: sumMoney(own, (u) => u.amount) }
    })
    .filter((u) => u.count > 0)
    .toSorted((a, b) => b.amount - a.amount)
  return { fee: annualFee, since: cycle?.start ?? null, until: cycle?.end ?? null, back: sumMoney(recent, (u) => u.amount), uses }
}

export function viewOf(state: CardState): CardView {
  const { perks } = productOf(state)
  const credits = perks.map((terms): Credit => {
    const setUpOn = state.setUps[setUpKey(terms)] ?? null
    const versions = terms.setUpBetween ? perks.filter((p) => p.setUpBetween).map((p) => p.key) : [terms.key]
    const uses = state.uses.filter((u) => versions.includes(u.perkKey))
    return { terms, setUpOn, uses, status: perkStatus(terms, { openedOn: state.openedOn, enrolledAt: setUpOn, uses }, DAY) }
  })
  const waiting = credits.filter((c) => c.status.state === 'needsSetup').map((c) => c.terms)
  const isOff = (c: Credit) => c.terms.period === 'ONCE' && c.status.state === 'available'
  const usable = (c: Credit) => c.status.state === 'available' || c.status.state === 'datesUnknown'
  return {
    state,
    open: credits.filter((c) => usable(c) && !isOff(c)).toSorted(byDeadline),
    setUps: [
      ...credits.filter(isOff).map(({ terms }) => ({ terms, unlocks: waiting.filter((p) => p.setUpWith === terms.key && startsNow(p)) })),
      ...waiting.filter((p) => !p.setUpWith).map((terms) => ({ terms, unlocks: [terms] })),
    ],
    done: credits.filter((c) => c.status.state === 'used'),
    year: feeYear(state),
  }
}
