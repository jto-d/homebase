import type { Charge } from '@/app/(app)/briefing/digest'
import { findProduct } from '@/lib/cardCatalog'
import { possibleToday } from '@/lib/date'
import type { ExpiringCredit, Update, UpdateOf } from '@/lib/updates'
import type { Digest } from '@/server/briefing'
import type { WaitingNote } from '@/server/notes'
import type { ArrivedRefund, ExpectedRefund } from '@/server/refunds'
import type { Bank } from '@/server/plaid'

export const alex = { id: 'u1', name: 'Alex', email: 'alex@example.com', color: 'teal' }
export const sam = { id: 'u2', name: 'Sam', email: 'sam@example.com', color: 'amber' }

const ICONS: Record<string, string> = {
  'Housing › Utilities': 'bolt',
  'Housing › Internet': 'wifi',
  'Food › Groceries': 'local_grocery_store',
  'Food › Restaurants': 'restaurant',
  'Transport › Transportation': 'directions_transit',
  'Transport › Gas': 'local_gas_station',
  'Health › Medicine / supplements': 'drugstore',
  'Personal › Personal spending': 'shopping_bag',
}

export const PATHS = Object.keys(ICONS)
export const iconOf = (path: string | null) => (path == null ? undefined : ICONS[path])

const card = { name: 'Rewards card', lastFour: '2222' }

const history = (category: string, splits: [percent: number, count: number][]): Charge['history'] => [
  {
    category,
    count: splits.reduce((sum, [, count]) => sum + count, 0),
    splits: splits.map(([partnerPercent, count]) => ({ partnerPercent, count })),
  },
]

function charge(id: string, merchant: string, amount: number, more: Partial<Charge> = {}): Charge {
  const category = more.category ?? null
  const partnerPercent = more.partnerPercent ?? null
  return {
    id,
    merchant,
    amount,
    date: '2026-12-22',
    originalAmount: null,
    refund: 0,
    refundExpected: false,
    ownerId: alex.id,
    account: card,
    note: null,
    seen: true,
    category,
    partnerPercent,
    reason: null,
    options: [],
    history: [],
    saved: category,
    suggestedPercent: partnerPercent,
    ...more,
  }
}

const groceries = {
  category: 'Food › Groceries',
  partnerPercent: 50,
  reason: 'You always split groceries.',
  history: history('Food › Groceries', [[50, 11], [0, 1]]),
}

export const sameMerchant = [
  charge('a1', 'Corner Market', 58.22, { ...groceries, date: '2026-12-21' }),
  charge('a2', 'Corner Market', 23.4, groceries),
  charge('a3', 'Corner Market', 91.15, { ...groceries, date: '2026-12-23' }),
]

const commute = { category: 'Transport › Transportation', partnerPercent: 0 }

export const manyMerchants = [
  charge('b1', 'Metro Pass', 12, { ...commute, reason: 'Commute.' }),
  charge('b2', 'City Bikes', 4.5, { ...commute, reason: 'A single ride.' }),
  charge('b3', 'Northside Parking Garage & Valet', 38, { ...commute, reason: 'Parking on a workday.' }),
  charge('b4', 'Airport Express', 21.75, { ...commute, reason: 'Matches your trip on Dec 20.' }),
]

export const fromNotes = [
  charge('c1', 'Bakery', 14.75, { category: 'Food › Restaurants', partnerPercent: 50, note: 'Coffee with Sam, split it' }),
  charge('c2', 'Hardware Store', 132.6, { category: 'Housing › Utilities', partnerPercent: 30, note: 'Lamp for the hall, Sam pays 30%' }),
]

export const unknown = [
  charge('d1', 'SQ *XK Trading', 49.99, {
    reason: 'I don’t recognize this one.',
    options: [
      { category: 'Personal › Personal spending', partnerPercent: 0 },
      { category: 'Food › Groceries', partnerPercent: 50 },
    ],
  }),
]

const bistro = {
  category: 'Food › Restaurants',
  history: history('Food › Restaurants', [[50, 3], [0, 2]]),
}

export const undecidedSplit = [
  charge('e1', 'Bistro', 72, bistro),
  charge('e2', 'Bistro', 31, { ...bistro, date: '2026-12-23' }),
]

export const withNote = [
  charge('g1', 'Garden Center', 64.2, { note: 'Plants for the balcony, ask Sam', category: 'Housing › Utilities', seen: false }),
]

export const forRows = [
  charge('h1', 'Corner Market', 58.22, groceries),
  charge('h2', 'Bakery', 14.75, { note: 'Coffee with Sam, split it', reason: 'Your note says to split it.', originalAmount: 29.5 }),
  charge('h3', 'International Furniture Warehouse of Springfield', 12480, { ownerId: null, account: null }),
]

const note = (id: string, text: string, candidateIds: string[]): WaitingNote => ({
  id,
  text,
  date: '2026-12-23',
  ownerId: alex.id,
  candidateIds,
  ruledOutIds: [],
})

export const noteCandidates = [
  charge('i1', 'Bookshop', 27.5, { date: '2026-12-23' }),
  charge('i2', 'Toy Shop', 27.5, { date: '2026-12-23' }),
]
export const askedNote = note('n1', 'Present for my cousin', ['i1', 'i2'])

const december = { year: 2026, month: 12 }

const daily = [64, 38, 112, 0, 86, 45, 131, 92, 18, 74, 156, 60, 41, 0, 97, 124, 58, 188, 96, 34, 72, 143, 65, 52]

export const pace: UpdateOf<'pace'> = {
  kind: 'pace',
  id: 'pace',
  month: december,
  planned: 2600,
  spent: 1846,
  left: 754,
  daily,
  monthGone: 24 / 31,
  daysLeft: 8,
  ending: 204,
  basedOn: 3,
  over: [{ label: 'Restaurants', by: 38 }],
}
export const paceNew: UpdateOf<'pace'> = { ...pace, ending: null, basedOn: 0, over: [] }
export const paceOver: UpdateOf<'pace'> = { ...pace, spent: 2718, left: -118, daily: daily.map((amount, i) => (i === 10 ? amount + 872 : amount)), ending: -240, over: [...pace.over, { label: 'Groceries', by: 92 }] }

function expiring(design: string, perkKey: string, left: number): ExpiringCredit {
  const product = findProduct(design)!
  const terms = product.perks.find(({ key }) => key === perkKey) as ExpiringCredit['terms']
  return {
    id: `${design}:${perkKey}`,
    cardId: design,
    cardName: product.name,
    terms,
    left,
    nextUse: left,
    lastDay: '2026-12-31',
    days: 6,
  }
}

const doordash = expiring('chase-sapphire-preferred', 'doordash-monthly', 10)
export const credit: UpdateOf<'credits'> = { kind: 'credits', id: 'credits', credits: [doordash] }
export const credits: UpdateOf<'credits'> = {
  ...credit,
  credits: [expiring('chase-aeroplan', 'air-canada', 50), expiring('united-quest', 'rideshare', 12), doordash],
}

export const renewal: UpdateOf<'renewal'> = {
  kind: 'renewal',
  id: 'renewal:film',
  subscriptionId: 'film',
  name: 'Film Club',
  day: '2026-12-28',
  days: 4,
  price: 99.99,
  partnerPercent: 50,
  share: 50,
}

export const lastWeek: UpdateOf<'week'> = {
  kind: 'week',
  id: 'week',
  from: '2026-12-14',
  to: '2026-12-20',
  total: 412,
  before: 477,
  days: [24, 58, 12, 0, 188, 96, 34].map((amount, i) => ({ day: `2026-12-${14 + i}`, amount })),
  count: 9,
  biggest: { day: '2026-12-18', merchant: 'Sushi House', amount: 188, budgetId: 'r' },
}

export const runningHigh: UpdateOf<'high'> = {
  kind: 'high',
  id: 'high',
  month: december,
  label: 'Groceries',
  spent: 446,
  usual: 340,
  count: 8,
  usualCount: 5,
  left: 54,
}

export const priceRise: UpdateOf<'price'> = {
  kind: 'price',
  id: 'price:fiber co',
  merchant: 'Fiber Co',
  day: '2026-12-15',
  now: 72,
  was: 65,
  same: 6,
}

export const lastMonth: UpdateOf<'close'> = {
  kind: 'close',
  id: 'close',
  month: { year: 2026, month: 11 },
  result: 212,
  toMove: 332,
  story: 'Move $120 to Roth IRA, as planned. Move $212 to Emergency Fund.',
  moves: [{ id: 'roth', label: 'Roth IRA', before: 0, after: 120 }, { id: 'emergency', label: 'Emergency Fund', before: 0, after: 212 }],
}

export const oldBalance: UpdateOf<'balance'> = {
  kind: 'balance',
  id: 'balance:hsa',
  accountId: 'hsa',
  name: 'HSA',
  balance: 3420,
  checked: '2026-11-20',
  days: 34,
}

const updates: Update[] = [credit, renewal, pace, lastMonth, priceRise, runningHigh, lastWeek, oldBalance]

function bought(id: string, merchant: string, date: string, bill: number, more: Partial<ExpectedRefund> = {}): ExpectedRefund {
  return { id, merchant, date, ownerId: alex.id, bill, room: bill, expected: 0, since: null, filed: true, ...more }
}

export const awaitedRefund = bought('r1', 'Shoe Shop', '2026-12-18', 89.5, { expected: 89.5, since: '2026-12-20', filed: false })

const refunded = { day: '2026-12-23', ownerId: alex.id }

export const matchedRefund: ArrivedRefund = {
  ...refunded,
  id: 'm1',
  merchant: 'Hardware Store',
  amount: 132.6,
  sure: true,
  options: [bought('r2', 'Hardware Store', '2026-12-20', 132.6)],
}

export const unclearRefund: ArrivedRefund = {
  ...refunded,
  id: 'm2',
  merchant: 'Corner Market',
  amount: 12.4,
  sure: false,
  options: [bought('r3', 'Corner Market', '2026-12-21', 58.22), bought('r4', 'Corner Market', '2026-12-17', 76.9)],
}

export const sampleDigest: Digest = {
  refunds: { arrived: [matchedRefund, unclearRefund], waiting: [awaitedRefund] },
  updates: Object.fromEntries(possibleToday().map((day) => [day, { [alex.id]: updates, [sam.id]: [paceNew] }])),
  agentRanAt: '2026-12-24T14:10:00.000Z',
  leaves: [alex, sam].flatMap(({ id }) => PATHS.map((path) => ({ ownerId: id, path, icon: ICONS[path]! }))),
  notes: [askedNote, note('n2', 'Cash for the dog walker, split it', [])],
  charges: [
    ...sameMerchant,
    ...fromNotes,
    ...unknown,
    ...noteCandidates,
    charge('j1', 'Pharmacy', 22.1, {
      ownerId: sam.id,
      category: 'Health › Medicine / supplements',
      partnerPercent: 0,
      reason: 'Usually Sam’s.',
    }),
  ],
}

const bank = (id: string, institutionName: string, syncError: string | null): Bank => ({
  id,
  institutionName,
  syncError,
  lastSyncedAt: '2026-12-24T18:40:00.000Z',
  nextSyncAt: null,
  needsSignIn: syncError != null,
})

export const healthyBanks = [bank('p1', 'First Bank', null)]
export const brokenBanks = [bank('p1', 'First Bank', null), bank('p2', 'Second Bank', 'The bank needs you to sign in again.')]
