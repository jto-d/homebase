import { typedMoney } from '@/lib/format'

export type Kind =
  | 'dining' | 'grocery' | 'onlineGrocery' | 'wholeFoods' | 'lyft' | 'rideshare' | 'transit' | 'united'
  | 'chaseTravel' | 'travel' | 'gas' | 'internet' | 'online' | 'amazon' | 'streaming' | 'other'
export type Program = 'chase' | 'united' | 'aeroplan' | 'cash'
export type Values = Record<Exclude<Program, 'cash'>, number>

export const DEFAULT_VALUES: Values = { chase: 1.7, united: 1.3, aeroplan: 1.4 }
export const UNIT: Record<Program, string> = { chase: 'points', united: 'miles', aeroplan: 'points', cash: 'cash back' }

export interface Card {
  id: string
  name: string
  program: Program
  rates: Partial<Record<Kind, number>> & { other: number }
  from2027?: Partial<Record<Kind, number>>
}

const sapphire: Card = {
  id: 'csp', name: 'Sapphire Preferred', program: 'chase',
  rates: { chaseTravel: 5, lyft: 5, dining: 3, gas: 3, streaming: 3, onlineGrocery: 3, travel: 2, united: 2, rideshare: 2, transit: 2, other: 1 },
}
const JACK: Card[] = [
  sapphire,
  { id: 'aeroplan', name: 'Aeroplan', program: 'aeroplan',
    rates: { travel: 3, united: 3, lyft: 3, rideshare: 3, transit: 3, dining: 3, grocery: 3, onlineGrocery: 3, wholeFoods: 3, gas: 2, other: 1 },
    from2027: { dining: 2, grocery: 2, onlineGrocery: 2, wholeFoods: 2 } },
  { id: 'quest', name: 'United Quest', program: 'united',
    rates: { united: 4, dining: 2, streaming: 2, travel: 2, lyft: 2, rideshare: 2, transit: 2, other: 1 } },
  { id: 'ink', name: 'Ink Business Cash', program: 'chase', rates: { internet: 5, lyft: 5, dining: 2, gas: 2, other: 1 } },
  { id: 'bofa', name: 'Customized Cash Rewards', program: 'cash', rates: { online: 3, amazon: 3, grocery: 2, onlineGrocery: 2, wholeFoods: 2, other: 1 } },
  { id: 'gateway', name: 'United Gateway', program: 'united', rates: { united: 2, gas: 2, lyft: 2, rideshare: 2, transit: 2, other: 1 } },
]
const CHRISTINA: Card[] = [
  sapphire,
  { id: 'prime', name: 'Prime Visa', program: 'cash',
    rates: { amazon: 5, wholeFoods: 5, chaseTravel: 5, dining: 2, gas: 2, lyft: 2, rideshare: 2, transit: 2, other: 1 } },
  { id: 'explorer', name: 'United Explorer', program: 'united', rates: { united: 3, dining: 2, other: 1 } },
]
export const CARDS: Record<string, Card[]> = { jack: JACK, christina: CHRISTINA }

export interface Use { line: string; icon: string; where?: string; kind: Kind }
const line = (name: string, icon: string, uses: [Kind, string?][]): Use[] => uses.map(([kind, where]) => ({ line: name, icon, where, kind }))

export const USES: Record<string, Use[]> = {
  jack: [
    ...line('Restaurants', 'restaurant', [['dining']]),
    ...line('Groceries', 'local_grocery_store', [['grocery']]),
    ...line('Rideshares', 'car', [['lyft', 'Lyft'], ['rideshare', 'Uber and others']]),
    ...line('Public Transport', 'directions_transit', [['transit']]),
    ...line('Travel', 'luggage', [['united', 'United'], ['chaseTravel', 'Booked on Chase Travel'], ['travel', 'Everywhere else']]),
    ...line('Gas', 'local_gas_station', [['gas']]),
    ...line('Personal spending', 'shopping_bag', [['online', 'Online']]),
    ...line('Subscriptions', 'streaming', [['streaming', 'Streaming']]),
    ...line('Internet', 'wifi', [['internet']]),
    ...line('Everything else', 'category', [['other']]),
  ],
  christina: [
    ...line('Restaurants', 'restaurant', [['dining']]),
    ...line('Groceries', 'local_grocery_store', [['wholeFoods', 'Whole Foods'], ['onlineGrocery', 'Ordered online'], ['grocery', 'Other stores']]),
    ...line('Rideshares', 'car', [['lyft', 'Lyft'], ['rideshare', 'Uber and others']]),
    ...line('Public Transport', 'directions_transit', [['transit']]),
    ...line('Travel', 'luggage', [['united', 'United'], ['chaseTravel', 'Booked on Chase Travel'], ['travel', 'Everywhere else']]),
    ...line('Gas', 'local_gas_station', [['gas']]),
    ...line('Personal spending', 'shopping_bag', [['amazon', 'Amazon']]),
    ...line('Subscriptions', 'streaming', [['streaming', 'Streaming']]),
    ...line('Everything else', 'category', [['other']]),
  ],
}

export const LEFT_OUT = 'Rent is left out, because paying it by card usually adds a fee.'

const HABITS: Record<string, Partial<Record<Kind, [cardId: string, monthly: number]>>> = {
  jack: {
    dining: ['csp', 600], grocery: ['csp', 160], lyft: ['csp', 60], rideshare: ['csp', 95], transit: ['csp', 30],
    united: ['quest', 300], travel: ['csp', 90], online: ['bofa', 400], streaming: ['csp', 70], internet: ['ink', 30], other: ['csp', 120],
  },
  christina: { dining: ['csp', 400], grocery: ['csp', 150], amazon: ['prime', 120], lyft: ['csp', 40], united: ['explorer', 150], other: ['csp', 100] },
}

export interface Ranked { card: Card; rate: number; worth: number; dropsTo?: number }

const worthOf = (card: Card, rate: number, values: Values) => (card.program === 'cash' ? rate : rate * values[card.program])

export function rank(person: string, kind: Kind, values: Values, in2027: boolean): Ranked[] {
  return CARDS[person]!
    .map((card) => {
      const now = card.rates[kind] ?? card.rates.other
      const next = card.from2027?.[kind] ?? now
      const rate = in2027 ? next : now
      return { card, rate, worth: worthOf(card, rate, values), dropsTo: !in2027 && next < now ? next : undefined }
    })
    .toSorted((a, b) => b.worth - a.worth)
}

export function switches(person: string, values: Values) {
  return USES[person]!.flatMap((use) => {
    const habit = HABITS[person]![use.kind]
    if (!habit) return []
    const ranked = rank(person, use.kind, values, true)
    const best = ranked[0]!
    const current = ranked.find((r) => r.card.id === habit[0])!
    const yearly = (habit[1] * 12 * (best.worth - current.worth)) / 100
    return [{ use, best, current, yearly }]
  })
}

export const rateText = ({ card, rate }: Pick<Ranked, 'card' | 'rate'>) =>
  card.program === 'cash' ? `${rate}% cash back` : `${rate}x ${UNIT[card.program]}`
export const worthText = (worth: number) => `${oneDecimal(worth)}%`
export const oneDecimal = (n: number) => typedMoney(Math.round(n * 10) / 10).slice(0, -1)
