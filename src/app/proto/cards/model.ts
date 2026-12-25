import { sumMoney } from '@/lib/budget'
import { setUpKey, type CardProduct, type CatalogPerk, type PurchaseKind } from '@/lib/cardCatalog'
import { addDays, cycleAround, daysBetween, monthOf, shiftMonths } from '@/lib/date'
import { fmtDollars, fmtMoney, fmtNearDay, plural } from '@/lib/format'
import { perkStatus, type PerkStatus, type PerkUse } from '@/lib/perks'
import { TODAY } from './sample'

export interface SampleUse extends PerkUse {
  id: string
  perkKey: string
  viaAgent: boolean
}

export interface SampleCard {
  id: string
  product: CardProduct
  ownerId: string
  openedOn: string | null
  enrolled: Record<string, string>
  uses: SampleUse[]
}

export interface Item {
  id: string
  card: SampleCard
  sameOn: SampleCard[]
  perk: CatalogPerk
  status: PerkStatus
  uses: SampleUse[]
}

export type Ask = 'nothing' | 'amount' | 'date' | 'never'

export const EVERYONE = 'everyone'

const limitOf = (perk: CatalogPerk) => perk.sharedLimit ?? (perk.key === 'dashpass' ? 'doordash' : null)

function membershipOf({ product }: SampleCard, limit: string) {
  return product.perks.find((p) => p.period === 'ONCE' && limitOf(p) === limit)
}

function bestFor(limit: string, cards: SampleCard[]): SampleCard | undefined {
  const offering = cards.filter((c) => membershipOf(c, limit))
  const turnedOn = (c: SampleCard) => c.enrolled[membershipOf(c, limit)!.key] ?? ''
  const worth = (c: SampleCard) =>
    sumMoney(c.product.perks.filter((p) => p.setUpWith === membershipOf(c, limit)!.key && p.period === 'MONTHLY'), (p) => p.amount ?? 0)
  const lasts = (c: SampleCard) => membershipOf(c, limit)!.endsOn ?? ''
  return offering.toSorted(
    (a, b) => turnedOn(b).localeCompare(turnedOn(a)) || worth(b) - worth(a) || lasts(b).localeCompare(lasts(a))
  )[0]
}

function countsOn(card: SampleCard, perk: CatalogPerk, all: SampleCard[]): boolean {
  const limit = limitOf(perk)
  if (!limit) return true
  const sharing = limit === 'doordash' ? all.filter((c) => c.ownerId === card.ownerId) : all
  return bestFor(limit, sharing)?.id === card.id
}

export function itemsOf(all: SampleCard[]): Item[] {
  return all.flatMap((card) =>
    card.product.perks
      .filter((perk) => countsOn(card, perk, all) && (!perk.setUpWith || card.enrolled[perk.setUpWith]))
      .map((perk): Item => {
        const own = card.uses.filter((u) => u.perkKey === perk.key)
        const status = perkStatus(perk, { openedOn: card.openedOn, enrolledAt: card.enrolled[setUpKey(perk)] ?? null, uses: own }, TODAY)
        const uses = own.filter((u) => !status.countedFrom || u.day >= status.countedFrom)
        return { id: `${card.id}:${perk.key}`, card, sameOn: [card], perk, status, uses }
      })
      .filter(({ status }) => status.state !== 'unavailable')
  )
}

export const isLeft = ({ status }: Item) => status.state !== 'used'

export function mergeSame(items: Item[]): Item[] {
  const merged: Item[] = []
  for (const item of items) {
    const same = merged.find((m) => m.perk.key === 'trusted-traveler' && m.perk.key === item.perk.key && m.card.ownerId === item.card.ownerId)
    if (same) same.sameOn = [...same.sameOn, item.card]
    else merged.push({ ...item })
  }
  return merged
}

export const leftIn = (items: Item[]) => sumMoney(items.filter(isLeft), (i) => i.status.left ?? 0)

export const shortDollars = (n: number) => (Number.isInteger(n) ? fmtDollars(n) : fmtMoney(n))

export const nameOf = ({ perk }: Pick<Item, 'perk'>) => perk.name.replace(/^\$\d+ /, '')

export const cardOf = ({ card, sameOn }: Item) => (sameOn.length > 1 ? `Any of ${sameOn.length} cards` : card.product.name)

export function askOf({ perk }: Pick<Item, 'perk'>): Ask {
  if (perk.period === 'ONCE') return 'date'
  if (perk.uses) return 'nothing'
  return perk.amount === null ? 'never' : 'amount'
}

export function valueOf({ perk, status }: Item): string {
  if (status.left !== null) return shortDollars(status.left)
  return status.usesLeft !== null && perk.period !== 'ONCE' ? `${status.usesLeft} left` : 'Free'
}

export function partOf({ perk, status }: Item): string | null {
  if (status.left === null || status.amount === null || status.left === status.amount) return null
  return perk.uses ? `${plural(status.usesLeft!, 'use')} left` : `${shortDollars(status.amount - status.left)} used`
}

export function whenOf(item: Item): string {
  const { status, perk } = item
  if (askOf(item) === 'never') return 'Every month'
  if (status.state === 'datesUnknown') return 'End date unknown'
  if (!status.lastDay) return 'Any time'
  const days = daysBetween(TODAY, status.lastDay)
  if (perk.period === 'ONCE' && days > 60) return 'Not turned on'
  return days === 0 ? 'Last day' : days <= 14 ? `${plural(days, 'day')} left` : `Until ${fmtNearDay(status.lastDay)}`
}

export const isSoon = ({ status }: Item) => status.lastDay !== null && daysBetween(TODAY, status.lastDay) <= 14

export const bySoonest = (a: Item, b: Item) =>
  (a.status.lastDay ?? '9').localeCompare(b.status.lastDay ?? '9') || (b.status.left ?? 0) - (a.status.left ?? 0)

export type Group = { key: string; title: string; items: Item[] }

function endsOn(day: string): string {
  const days = daysBetween(TODAY, day)
  return `Ends ${fmtNearDay(day)}${days <= 14 ? `, ${days === 0 ? 'today' : `in ${plural(days, 'day')}`}` : ''}`
}

export function noteOf(item: Item): string | null {
  if (item.status.state !== 'needsSetup') return partOf(item)?.toLowerCase() ?? null
  return item.perk.yearlyOptIn ? 'turn it on first' : 'not confirmed yet'
}

export function groupByDate(items: Item[]): Group[] {
  const place = (item: Item) => {
    const { status, perk } = item
    if (askOf(item) === 'never') return 'any'
    if (status.state === 'datesUnknown') return 'unknown'
    if (!status.lastDay) return 'any'
    if (perk.period === 'ONCE' && daysBetween(TODAY, status.lastDay) > 60) return 'off'
    return status.lastDay
  }
  const rest = { off: 'Not turned on yet', unknown: 'End date unknown', any: 'Any time' }
  const days = [...new Set(items.map(place))].filter((p) => !(p in rest)).toSorted()
  return [...days.map((day) => [day, endsOn(day)] as const), ...Object.entries(rest)]
    .map(([key, title]) => ({ key, title, items: items.filter((i) => place(i) === key).toSorted((a, b) => (b.status.left ?? 0) - (a.status.left ?? 0)) }))
    .filter((g) => g.items.length > 0)
}

const PURCHASES: { key: string; title: string; icon: string; kinds: PurchaseKind[] }[] = [
  { key: 'groceries', title: 'Groceries and household', icon: 'local_grocery_store', kinds: ['groceries', 'household', 'shopping'] },
  { key: 'flights', title: 'Flights', icon: 'flight', kinds: ['flight'] },
  { key: 'hotels', title: 'Hotels', icon: 'hotel', kinds: ['hotel'] },
  { key: 'cars', title: 'Car rentals', icon: 'car', kinds: ['carRental'] },
  { key: 'rides', title: 'Rides and transit', icon: 'directions_transit', kinds: ['rideshare', 'transit'] },
  { key: 'airport', title: 'At the airport', icon: 'luggage', kinds: ['airportLounge', 'airportSecurity'] },
  { key: 'streaming', title: 'Streaming', icon: 'streaming', kinds: ['streaming'] },
  { key: 'museums', title: 'Museums', icon: 'landmark', kinds: ['museum'] },
]

export type Purchase = Group & { icon: string }

export function groupByPurchase(items: Item[]): Purchase[] {
  return PURCHASES.map(({ kinds, ...p }) => ({ ...p, items: items.filter((i) => kinds.includes(i.perk.kinds[0]!)).toSorted(bySoonest) })).filter(
    (g) => g.items.length > 0
  )
}

export interface Fee {
  card: SampleCard
  fee: number
  back: number
  renews: string | null
}

export function feeOf(card: SampleCard): Fee {
  const year = card.openedOn && cycleAround(TODAY, card.openedOn, 12)
  const from = year ? year.start : shiftMonths(TODAY, -12)
  return {
    card,
    fee: card.product.annualFee,
    back: sumMoney(card.uses.filter((u) => u.day >= from), (u) => u.amount),
    renews: year ? addDays(year.end, 1) : null,
  }
}

export const byFee = (a: Fee, b: Fee) => b.fee - a.fee || b.back - a.back

export const nextMonthStart = () => fmtNearDay(shiftMonths(`${TODAY.slice(0, 7)}-01`, 1))

export const thisYear = () => monthOf(TODAY).year
