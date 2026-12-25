import { toCents } from '@/lib/budget'
import type { EarningKind, PurchaseKind } from '@/lib/cardCatalog'
import { earnedName, KIND_NAMES, ownedProducts, rankCards, rateName } from '@/lib/earning'
import { firstName } from '@/lib/members'
import { listCards, markPerkUsed, setPerkSetUp, undoPerkUse, type Card, type CardPerk, type Cards } from './cards'
import { membersOf } from './household'
import type { Viewer } from './session'

type Member = Awaited<ReturnType<typeof membersOf>>[number]

interface Offer extends CardPerk {
  card: Card
}

const lettersOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '')

function isSameStore(a: string, b: string): boolean {
  const [x, y] = [lettersOf(a), lettersOf(b)]
  return x !== '' && y !== '' && (x.includes(y) || y.includes(x))
}

const isMembership = ({ terms }: Offer) => terms.period === 'ONCE'

const isUnconfirmed = (offer: Offer) => offer.status.state === 'needsSetup' || isMembership(offer)

const isOneCardPerHousehold = ({ terms }: Offer) => terms.sharedLimit === 'instacart'

function limitOf(offer: Offer): string | null {
  if (isOneCardPerHousehold(offer)) return 'instacart'
  const limit = offer.terms.sharedLimit ?? (isMembership(offer) ? offer.terms.key : null)
  return limit && `${offer.card.ownerId} ${limit}`
}

function isRuledOut(offer: Offer, all: readonly Offer[]): boolean {
  const limit = limitOf(offer)
  if (limit === null) return false
  const same = all.filter((o) => limitOf(o) === limit)
  const { countedFrom } = offer.status
  if (!isOneCardPerHousehold(offer)) {
    return same.some(
      (o) =>
        o.status.state === 'used' && (isMembership(o) || o.uses.some(({ day }) => !countedFrom || day >= countedFrom))
    )
  }
  const lastTurnedOn = same.filter((o) => o.setUpOn).toSorted((a, b) => b.setUpOn!.localeCompare(a.setUpOn!))[0]
  return lastTurnedOn !== undefined && lastTurnedOn.card.id !== offer.card.id
}

function byUsefulness(userId: string, stores: readonly string[]) {
  const rank = (offer: Offer) => [
    offer.card.ownerId === userId ? 0 : 1,
    isUnconfirmed(offer) ? 1 : 0,
    -toCents(offer.status.nextUse ?? 0),
    offer.terms.where.some((place) => stores.some((store) => isSameStore(store, place))) ? 0 : 1,
    offer.terms.setUpBetween ? 1 : 0,
  ]
  return (a: Offer, b: Offer) => {
    const [x, y] = [rank(a), rank(b)]
    const difference = x.map((value, i) => value - y[i]!).find((d) => d !== 0)
    return difference ?? (a.status.lastDay ?? '9999').localeCompare(b.status.lastDay ?? '9999')
  }
}

function unconfirmed(offer: Offer): string | undefined {
  if (isMembership(offer)) return 'Nobody has said whether this is already on.'
  if (offer.status.state !== 'needsSetup') return undefined
  const membership = offer.card.perks.find(({ terms }) => terms.key === offer.terms.setUpWith)
  return [offer.terms.needs, membership && `If it isn’t on yet: ${membership.terms.how}`].filter(Boolean).join(' ')
}

function offerFor(offer: Offer, alternatives: readonly Offer[], members: readonly Member[]) {
  const { card, terms, status, setUpOn } = offer
  const needsActiveMembership = terms.setUpWith !== undefined && status.state !== 'needsSetup'
  const otherCards = alternatives.filter(
    (o, i) => o.card.id !== card.id && alternatives.findIndex(({ card: { id } }) => id === o.card.id) === i
  )
  return {
    cardId: card.id,
    perkKey: terms.key,
    perk: terms.name,
    worth: status.nextUse ?? undefined,
    usesLeft: status.usesLeft !== null && status.usesLeft > 1 ? status.usesLeft : undefined,
    where: terms.where,
    payWith: { card: card.name, lastFour: card.lastFour ?? undefined },
    applies: terms.delivery,
    expires: status.lastDay ?? undefined,
    resetUnknown: terms.reset === 'ANNIVERSARY' && !card.openedOn ? true : undefined,
    how: terms.how,
    unconfirmed: unconfirmed(offer),
    needs: needsActiveMembership ? (terms.needs ?? undefined) : undefined,
    setUpOn: needsActiveMembership ? (setUpOn ?? undefined) : undefined,
    orOnCard:
      isUnconfirmed(offer) && otherCards.length > 0
        ? otherCards.map((o) => ({
            cardId: o.card.id,
            perkKey: o.terms.key,
            card: o.card.name,
            lastFour: o.card.lastFour ?? undefined,
            person: o.card.ownerId === card.ownerId ? undefined : personOf(o.card.ownerId, members),
          }))
        : undefined,
  }
}

function fittingOffers(all: readonly Offer[], userId: string, kinds: readonly PurchaseKind[], stores: readonly string[]) {
  const fitting = all
    .filter(({ terms, status }) => status.state !== 'used' && status.state !== 'unavailable' && terms.kinds.some((k) => kinds.includes(k)))
    .filter((offer) => !isRuledOut(offer, all))
    .filter(({ card, terms }, _, open) => !open.some((o) => o.card.id === card.id && o.terms.setUpWith === terms.key))
    .toSorted(byUsefulness(userId, stores))

  return fitting.flatMap((offer) => {
    const limit = limitOf(offer)
    const same = limit === null ? [offer] : fitting.filter((o) => limitOf(o) === limit)
    if (same[0] === offer) return { offer, alternatives: same }
    return isOneCardPerHousehold(offer) && same[0]?.card.id === offer.card.id ? { offer, alternatives: [] } : []
  })
}

const nameOf = (member: Member) => (member.name?.trim() ? firstName(member) : 'No name saved')

function personOf(ownerId: string | null, members: readonly Member[]): string {
  const owner = members.find((m) => m.id === ownerId)
  return owner ? nameOf(owner) : 'joint'
}

function accountsWithoutCard({ accounts }: Cards, members: readonly Member[]) {
  const unknown = accounts.filter((a) => a.cardId === null)
  if (unknown.length === 0) return undefined
  return unknown.map(({ name, mask, ownerId }) => ({
    account: name,
    lastFour: mask ?? undefined,
    person: personOf(ownerId, members),
  }))
}

const KINDS_BY_STORE: { words: RegExp; kind: EarningKind }[] = [
  { words: /\bwhole ?foods\b/i, kind: 'wholeFoods' },
  { words: /\bamazon\b/i, kind: 'amazon' },
  { words: /\blyft\b/i, kind: 'lyft' },
  { words: /\bchase travel\b/i, kind: 'chaseTravel' },
  { words: /\b(costco|sam[’']?s club|bj[’']?s)\b/i, kind: 'wholesaleClubs' },
  { words: /\b(target|walmart)\b/i, kind: 'shopping' },
  { words: /^united$|\bunited( ?airlines|\.com)\b/i, kind: 'united' },
]

const ONLINE: Partial<Record<EarningKind, EarningKind>> = {
  groceries: 'onlineGroceries',
  household: 'onlineShopping',
  shopping: 'onlineShopping',
}

function earningKindsOf(kinds: readonly PurchaseKind[], stores: readonly string[], inStore: boolean): EarningKind[] {
  const byStore = stores.flatMap((store) => KINDS_BY_STORE.find(({ words }) => words.test(store))?.kind ?? kinds)
  const bought = stores.length > 0 ? byStore : kinds
  return [...new Set(inStore ? bought : bought.map((kind) => ONLINE[kind] ?? kind))]
}

function bestCardsFor(member: Member, cards: readonly Card[], kinds: readonly EarningKind[], today: string) {
  const products = ownedProducts(cards.filter((c) => c.ownerId === member.id))
  return kinds.flatMap((kind) =>
    rankCards(products, kind, today)
      .slice(0, 1)
      .map((best) => ({
        person: nameOf(member),
        for: KIND_NAMES[kind],
        card: best.product.name,
        earns: earnedName(best),
        terms:
          [best.limit, best.note, best.next && `${rateName(best.product, best.next.rate)} from ${best.next.from}`]
            .filter(Boolean)
            .join('. ') || undefined,
      }))
  )
}

export async function checkPurchase(
  { householdId, userId }: Viewer,
  { kinds, stores = [], inStore, today }: { kinds: PurchaseKind[]; stores?: string[]; inStore: boolean; today: string }
) {
  const [cards, members] = await Promise.all([listCards(householdId, today), membersOf(householdId)])
  const all = cards.cards.flatMap((card) => card.perks.map((perk): Offer => ({ ...perk, card })))
  const offers = fittingOffers(all, userId, kinds, stores)
  const perksOf = (id: string) =>
    offers.filter((o) => o.offer.card.ownerId === id).map((o) => offerFor(o.offer, o.alternatives, members))
  const other = members.find((m) => m.id !== userId)
  const otherPerks = other ? perksOf(other.id) : []
  const earningKinds = earningKindsOf(kinds, stores, inStore)
  const callerFirst = members.toSorted((a, b) => Number(b.id === userId) - Number(a.id === userId))

  return {
    perks: perksOf(userId),
    otherPerson: other && otherPerks.length > 0 ? { person: nameOf(other), perks: otherPerks } : undefined,
    bestCards: callerFirst.flatMap((m) => bestCardsFor(m, cards.cards, earningKinds, today)),
    accountsWithoutCard: accountsWithoutCard(cards, members),
  }
}

function listedPerk({ terms, status, setUpOn, uses }: CardPerk, withDescriptions: boolean) {
  const isOn = terms.period === 'ONCE' && status.state === 'used'
  const isOpen = status.state !== 'used' && status.state !== 'unavailable'
  return {
    perkKey: terms.key,
    perk: terms.name,
    status: isOn ? 'on' : status.state,
    amount: status.amount ?? undefined,
    left: isOpen ? (status.left ?? undefined) : undefined,
    usesLeft: isOpen && status.usesLeft !== null && status.usesLeft > 1 ? status.usesLeft : undefined,
    periodEnds: isOn ? undefined : (status.lastDay ?? undefined),
    onSince: isOn ? (setUpOn ?? undefined) : undefined,
    needs: status.state === 'needsSetup' ? (terms.needs ?? undefined) : undefined,
    uses:
      uses.length > 0
        ? uses.map(({ id, day, amount, description }) => ({
            useId: id,
            date: day,
            amount: amount || undefined,
            description: withDescriptions ? (description ?? undefined) : undefined,
          }))
        : undefined,
  }
}

export async function cardsByPerson(
  { householdId }: Viewer,
  { today, withDescriptions }: { today: string; withDescriptions: boolean }
) {
  const [cards, members] = await Promise.all([listCards(householdId, today), membersOf(householdId)])
  return {
    people: members.map((member) => ({
      person: nameOf(member),
      cards: cards.cards
        .filter((c) => c.ownerId === member.id)
        .map((c) => ({
          cardId: c.id,
          card: c.name,
          lastFour: c.lastFour ?? undefined,
          annualFee: c.annualFee,
          opened: c.openedOn ?? undefined,
          perks: c.perks.map((perk) => listedPerk(perk, withDescriptions)),
        })),
    })),
    accountsWithoutCard: accountsWithoutCard(cards, members),
  }
}

export async function recordPerkUse(
  viewer: Viewer,
  { date, ...use }: { cardId: string; perkKey: string; date: string; amount?: number; description?: string; another: boolean }
) {
  const { useId, amount, perk, status } = await markPerkUsed(viewer, { ...use, day: date, viaAgent: true })
  return {
    useId,
    perk: perk.name,
    amount: perk.amount === null ? undefined : amount,
    left: status.left ?? undefined,
    usesLeft: status.usesLeft ?? undefined,
    periodEnds: status.lastDay ?? undefined,
  }
}

export async function removePerkUse({ householdId }: Viewer, { useId }: { useId: string }) {
  await undoPerkUse(householdId, { useId })
  return { undone: useId }
}

export async function savePerkSetUp(
  { householdId }: Viewer,
  { cardId, perkKey, date }: { cardId: string; perkKey: string; date: string | null }
) {
  const { credits, ...saved } = await setPerkSetUp(householdId, { cardId, perkKey, day: date })
  return { ...saved, credits: credits.length > 0 ? credits : undefined }
}
