import type { Card, CardPerk, SavedUse } from '@/server/cards'
import { sumMoney } from './budget'
import { setUpKey, type CatalogPerk } from './cardCatalog'
import { addDays, daysBetween } from './date'
import { capitalize, fmtNearDay, fmtShortMoney, plural } from './format'
import { readPerk } from './perks'

export interface ListedPerk extends CardPerk {
  id: string
  card: Card
  sameOn: Card[]
}

export type PerkEdit =
  | { cardId: string; perkKey: string; use: SavedUse }
  | { undone: string }
  | { cardId: string; perkKey: string; setUpOn: string | null }
  | { cardId: string; openedOn: string | null }

const COUNTDOWN_DAYS = 14
const SET_UP_SOON_DAYS = 60

function usesOfAnyVersion(card: Card, { setUpWith }: CatalogPerk): SavedUse[] {
  const versions = card.perks.filter(({ terms }) => terms.setUpBetween && terms.setUpWith === setUpWith)
  return versions.find(({ uses }) => uses.length > 0)?.uses ?? []
}

export function applyPerkEdit(cards: Card[], edit: PerkEdit, today: string): Card[] {
  return cards.map((card) => {
    if ('cardId' in edit && edit.cardId !== card.id) return card
    const openedOn = 'openedOn' in edit ? edit.openedOn : card.openedOn
    const perks = card.perks.map(({ terms, status, setUpOn, uses }) => {
      const history = { openedOn, enrolledAt: setUpOn, uses }
      if ('setUpOn' in edit && terms.setUpBetween) history.uses = usesOfAnyVersion(card, terms)
      if ('undone' in edit) history.uses = uses.filter(({ id }) => id !== edit.undone)
      if ('setUpOn' in edit && setUpKey(terms) === edit.perkKey) history.enrolledAt = edit.setUpOn
      if ('use' in edit && terms.key === edit.perkKey) {
        history.uses = [edit.use, ...uses]
        if (status.state === 'needsSetup') history.enrolledAt = edit.use.day
      }
      return readPerk(terms, history, today)
    })
    let { recentUses } = card
    if ('undone' in edit) recentUses = recentUses.filter(({ id }) => id !== edit.undone)
    if ('use' in edit) recentUses = [edit.use, ...recentUses]
    return { ...card, openedOn, perks, recentUses }
  })
}

function limitOf(card: Card, terms: CatalogPerk) {
  return terms.sharedLimit ?? card.perks.find((p) => p.terms.setUpWith === terms.key)?.terms.sharedLimit
}

function cardToUse(limit: 'doordash' | 'instacart', cards: readonly Card[]): Card | undefined {
  const ranked = cards.flatMap((card) => {
    const membership = card.perks.find(({ terms }) => terms.period === 'ONCE' && limitOf(card, terms) === limit)
    if (!membership) return []
    const credits = card.perks.filter(({ terms }) => terms.setUpWith === membership.terms.key)
    return {
      card,
      isUsed: limit === 'doordash' && credits.some(({ uses }) => uses.length > 0),
      setUpOn: membership.setUpOn ?? '',
      worth: sumMoney(credits.filter(({ terms }) => terms.period === 'MONTHLY'), ({ terms }) => terms.amount ?? 0),
      endsOn: membership.terms.endsOn ?? '',
    }
  })
  return ranked.toSorted(
    (a, b) =>
      Number(b.isUsed) - Number(a.isUsed) ||
      b.setUpOn.localeCompare(a.setUpOn) ||
      b.worth - a.worth ||
      b.endsOn.localeCompare(a.endsOn)
  )[0]?.card
}

function isListed({ card, terms, status, setUpOn }: ListedPerk, cards: readonly Card[]): boolean {
  if (status.state === 'unavailable' || (terms.setUpWith && !setUpOn)) return false
  const limit = limitOf(card, terms)
  if (!limit) return true
  const sharing = limit === 'doordash' ? cards.filter((c) => c.ownerId === card.ownerId) : cards
  return cardToUse(limit, sharing)?.id === card.id
}

export const isLeft = ({ status }: ListedPerk) => status.state !== 'used'

function mergeTravelerFees(perks: readonly ListedPerk[]): ListedPerk[] {
  return perks.flatMap((perk) => {
    if (perk.terms.key !== 'trusted-traveler') return perk
    const same = perks.filter((p) => p.terms.key === perk.terms.key && p.card.ownerId === perk.card.ownerId)
    if (same[0] !== perk) return []
    const counted = same.find((p) => !isLeft(p)) ?? perk
    return { ...counted, id: perk.id, sameOn: same.map((p) => p.card) }
  })
}

export function listPerks(cards: readonly Card[]): ListedPerk[] {
  const all = cards.flatMap((card) =>
    card.perks.map((perk): ListedPerk => ({ ...perk, id: `${card.id}:${perk.terms.key}`, card, sameOn: [card] }))
  )
  return mergeTravelerFees(all.filter((perk) => isListed(perk, cards)))
}

export function perksOf(card: Card, cards: readonly Card[]): { left: ListedPerk[]; done: ListedPerk[] } {
  const own = card.perks.map((perk): ListedPerk => ({ ...perk, id: perk.terms.key, card, sameOn: [card] }))
  const listed = listPerks(cards).filter((perk) => isLeft(perk) && perk.sameOn.some(({ id }) => id === card.id))
  const isListedLeft = ({ terms }: ListedPerk) => listed.some((perk) => perk.terms.key === terms.key)
  const isRepeat = ({ terms }: ListedPerk, at: number) =>
    terms.setUpBetween && own.slice(at + 1).some((perk) => perk.terms.setUpWith === terms.setUpWith && perk.terms.setUpBetween && perk.uses.length > 0)
  return {
    left: own.filter(isListedLeft),
    done: own.filter((perk, i) => !isListedLeft(perk) && !isRepeat(perk, i) && (!isLeft(perk) || perk.uses.length > 0)),
  }
}

export function perkBack({ terms, status }: ListedPerk): string | null {
  if (!status.lastDay || status.lastDay === terms.endsOn) return null
  return `Back ${fmtNearDay(addDays(status.lastDay, 1))}`
}

export const totalLeft = (perks: readonly ListedPerk[]) => sumMoney(perks, ({ status }) => status.left ?? 0)

export const perkName = ({ terms }: Pick<ListedPerk, 'terms'>) => terms.name.replace(/^\$\d+ /, '')

export const perkCard = ({ card, sameOn }: ListedPerk) => (sameOn.length > 1 ? `Any of ${sameOn.length} cards` : card.name)

export function perkValue({ terms, status }: ListedPerk): string {
  if (status.left !== null) return fmtShortMoney(status.left)
  return status.usesLeft !== null && terms.period !== 'ONCE' ? `${status.usesLeft} left` : 'Free'
}

function partUsed({ terms, status }: ListedPerk): string | null {
  const { left, amount, usesLeft } = status
  if (left === null || amount === null || left === amount) return null
  return terms.uses ? `${usesLeft} of ${terms.uses} left` : `${fmtShortMoney(amount - left)} of ${fmtShortMoney(amount)} used`
}

export function perkNote(perk: ListedPerk): string | null {
  if (perk.status.state !== 'needsSetup') return partUsed(perk)
  if (perk.terms.period === 'ONCE') return null
  return perk.terms.yearlyOptIn ? 'turn it on first' : 'not confirmed yet'
}

const EVERY: Partial<Record<CatalogPerk['period'], string>> = {
  MONTHLY: 'Every month',
  QUARTERLY: 'Every 3 months',
  SEMI_ANNUAL: 'Every 6 months',
}

function whatItAdds({ card, terms }: ListedPerk, today: string): string | null {
  const credits = card.perks.filter(
    ({ terms: { setUpWith, setUpBetween }, status }) =>
      setUpWith === terms.key &&
      status.state !== 'unavailable' &&
      (!setUpBetween || (today >= setUpBetween.from && today <= setUpBetween.to))
  )
  const every = credits[0] && EVERY[credits[0].terms.period]
  return every ? `Adds ${fmtShortMoney(sumMoney(credits, ({ status }) => status.amount ?? 0))} ${every.toLowerCase()}` : null
}

export function perkLine(perk: ListedPerk, today: string): string | null {
  if (perk.terms.period === 'ONCE') return whatItAdds(perk, today)
  const note = perkNote(perk)
  return note ? capitalize(note) : (EVERY[perk.terms.period] ?? null)
}

const isUncounted = ({ terms }: ListedPerk) => terms.amount === null && !terms.uses && terms.period !== 'ONCE'

const isYearUnknown = ({ terms, card }: ListedPerk) => terms.reset === 'ANNIVERSARY' && !card.openedOn

function useBy(day: string, today: string): string {
  const days = daysBetween(today, day)
  const left = days === 0 ? ', last day' : days <= COUNTDOWN_DAYS ? `, ${plural(days, 'day')} left` : ''
  return `Use by ${fmtNearDay(day)}${left}`
}

const UNDATED = { setUp: 'Turn on first', yearUnknown: 'Use once a year', any: 'Use any time' }

function placeOf(perk: ListedPerk, today: string): string {
  const { terms, status } = perk
  if (isYearUnknown(perk)) return 'yearUnknown'
  if (isUncounted(perk) || !status.lastDay) return terms.period === 'ONCE' ? 'setUp' : 'any'
  return terms.period === 'ONCE' && daysBetween(today, status.lastDay) > SET_UP_SOON_DAYS ? 'setUp' : status.lastDay
}

export function perkWhen(perk: ListedPerk, today: string): string {
  const { terms, status, setUpOn } = perk
  if (status.state === 'used') return terms.period === 'ONCE' && setUpOn ? `On since ${fmtNearDay(setUpOn)}` : 'All used'
  if (isUncounted(perk)) return 'Every month'
  const place = placeOf(perk, today)
  const when = place in UNDATED ? UNDATED[place as keyof typeof UNDATED] : useBy(place, today)
  return [when, perkNote(perk)].filter(Boolean).join(', ')
}

export function groupPerks(perks: readonly ListedPerk[], today: string) {
  const days = [...new Set(perks.map((p) => placeOf(p, today)))].filter((place) => !(place in UNDATED)).toSorted()
  return [...days.map((day) => [day, useBy(day, today)] as const), ...Object.entries(UNDATED)]
    .map(([key, title]) => {
      const items = perks
        .filter((p) => placeOf(p, today) === key)
        .toSorted((a, b) => (b.status.left ?? 0) - (a.status.left ?? 0))
      return { key, title, items, undated: key === 'yearUnknown' ? [...new Set(items.map((p) => p.card))] : [] }
    })
    .filter(({ items }) => items.length > 0)
}
