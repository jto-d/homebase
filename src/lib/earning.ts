import type { CardProduct, EarningKind, EarningRate, RewardsProgram } from './cardCatalog'
import { addDays, daysBetween } from './date'

export const POINT_CENTS: Record<RewardsProgram, number> = {
  'chase-ultimate-rewards': 1.7,
  'united-mileageplus': 1.3,
  aeroplan: 1.4,
}

export interface Earned extends Pick<EarningRate, 'rate' | 'limit' | 'note'> {
  product: CardProduct
  centsBack: number
  next: { rate: number; from: string } | null
}

export interface RankedKind {
  kind: EarningKind
  ranked: Earned[]
}

const BROADER: Partial<Record<EarningKind, EarningKind>> = {
  onlineGroceries: 'groceries',
  wholeFoods: 'groceries',
  amazon: 'onlineShopping',
  onlineShopping: 'shopping',
  lyft: 'rideshare',
  rideshare: 'travel',
  transit: 'travel',
  united: 'flight',
  flight: 'travel',
  hotel: 'travel',
  carRental: 'travel',
  vacationHomes: 'travel',
  renownedHotels: 'chaseTravel',
  chaseTravel: 'travel',
}

const BASE: EarningRate = { kinds: ['other'], rate: 1 }
const CHANGE_SOON_DAYS = 60

function broaderKinds(kind: EarningKind): EarningKind[] {
  const broader = BROADER[kind]
  return broader ? [broader, ...broaderKinds(broader)] : []
}

export function ratesOn({ earning }: CardProduct, day: string): EarningRate[] {
  return [...earning.rates, BASE]
    .filter(({ startsOn, endsOn }) => (!startsOn || day >= startsOn) && (!endsOn || day <= endsOn))
    .toSorted((a, b) => b.rate - a.rate)
}

export function earnedOn(product: CardProduct, kind: EarningKind, day: string): Earned {
  const fitting = [kind, ...broaderKinds(kind)]
  const { rate, limit, note, endsOn } =
    ratesOn(product, day).find(({ kinds }) => kinds.some((k) => fitting.includes(k))) ?? BASE
  const cents = product.rewardsProgram ? POINT_CENTS[product.rewardsProgram] : 1
  const from = endsOn && daysBetween(day, endsOn) < CHANGE_SOON_DAYS ? addDays(endsOn, 1) : null
  return {
    product,
    rate,
    limit,
    note,
    centsBack: Math.round(rate * cents * 10) / 10,
    next: from ? { rate: earnedOn(product, kind, from).rate, from } : null,
  }
}

export function rankCards(products: readonly CardProduct[], kind: EarningKind, day: string): Earned[] {
  return products.map((product) => earnedOn(product, kind, day)).toSorted((a, b) => b.centsBack - a.centsBack)
}

export function rankKinds(products: readonly CardProduct[], kinds: readonly EarningKind[], day: string): RankedKind[] {
  const all = kinds.map((kind) => ({ kind, ranked: rankCards(products, kind, day) }))
  return all.filter(({ kind, ranked: [best] }) => {
    const nearest = broaderKinds(kind).find((k) => kinds.includes(k))
    const broader = all.find((other) => other.kind === nearest)?.ranked[0]
    const isSame = best?.product === broader?.product && best?.rate === broader?.rate
    return kind !== 'shopping' && best && !isSame
  })
}
