import { findProduct } from '@/lib/cardCatalog'
import type { Account } from '@/server/accounts'
import type { Bank } from '@/server/plaid'

export const DAY = '2026-12-25'

export const alex = { id: 'u1', name: 'Alex', email: 'alex@example.com', color: 'teal' }
export const sam = { id: 'u2', name: 'Sam', email: 'sam@example.com', color: 'amber' }

const syncedAt = new Date().toISOString()

const bank = (id: string, institutionName: string, ownerId: string | null) =>
  ({ id, institutionName, ownerId, lastSyncedAt: syncedAt, syncError: null, needsSignIn: false, nextSyncAt: syncedAt }) as unknown as Bank

export const banks: Bank[] = [bank('b1', 'Chase', alex.id), bank('b2', 'Chase', sam.id), bank('b3', 'Ally', null)]

function account(id: string, kind: Account['kind'], name: string, mask: string, bankId: string, ownerId: string | null, balance: number): Account {
  const institutionName = banks.find((b) => b.id === bankId)!.institutionName
  return { id, kind, name, mask, bankId, ownerId, balance, institutionName, subtype: null, holdings: [], typedAt: null }
}

export const accounts: Account[] = [
  account('checking', 'cash', 'Joint checking', '1180', 'b3', null, 6240.18),
  account('savings', 'cash', 'Savings', '1181', 'b3', null, 18400),
  account('quest', 'credit', 'United Quest', '4821', 'b1', alex.id, -1284.52),
  account('sapphire', 'credit', 'Sapphire Preferred', '7730', 'b1', alex.id, -412.9),
  account('ink', 'credit', 'Ink Cash', '0092', 'b1', alex.id, -58.2),
  account('explorer', 'credit', 'United Explorer', '3316', 'b2', sam.id, -640.75),
  account('prime', 'credit', 'Prime Visa', '9054', 'b2', sam.id, -221.34),
  account('unknown', 'credit', 'CREDIT CARD', '5508', 'b3', null, -75),
]

export interface ProtoUse {
  id: string
  perkKey: string
  day: string
  amount: number
}

export interface CardState {
  accountId: string
  design: string
  ownerId: string
  openedOn: string | null
  setUps: Record<string, string>
  uses: ProtoUse[]
}

function used(accountId: string, uses: [perkKey: string, day: string, amount: number][]): ProtoUse[] {
  return uses.map(([perkKey, day, amount], i) => ({ id: `${accountId}-${i}`, perkKey, day, amount }))
}

export const startingCards: CardState[] = [
  {
    accountId: 'quest',
    design: 'united-quest',
    ownerId: alex.id,
    openedOn: '2023-03-14',
    setUps: { dashpass: '2026-10-02', rideshare: '2026-01-09', 'award-discount-anniversary': '2024-03-14' },
    uses: used('quest', [
      ['trusted-traveler', '2024-05-20', 120],
      ['rideshare', '2026-04-11', 8],
      ['rideshare', '2026-06-02', 8],
      ['rideshare', '2026-09-19', 8],
      ['avis-budget', '2026-08-22', 40],
      ['united-travel', '2026-10-05', 120],
      ['doordash-monthly', '2026-10-16', 10],
      ['doordash-monthly', '2026-11-08', 10],
      ['rideshare', '2026-12-06', 5],
    ]),
  },
  {
    accountId: 'sapphire',
    design: 'chase-sapphire-preferred',
    ownerId: alex.id,
    openedOn: null,
    setUps: { dashpass: '2026-02-01' },
    uses: used('sapphire', [
      ['doordash-monthly', '2026-05-12', 10],
      ['doordash-monthly', '2026-12-03', 10],
    ]),
  },
  { accountId: 'ink', design: 'chase-ink-cash', ownerId: alex.id, openedOn: '2025-06-01', setUps: {}, uses: [] },
  {
    accountId: 'explorer',
    design: 'united-explorer',
    ownerId: sam.id,
    openedOn: '2024-07-08',
    setUps: { rideshare: '2026-01-04', 'instacart-plus': '2026-11-20' },
    uses: used('explorer', [
      ['united-hotels', '2026-07-30', 50],
      ['united-hotels', '2026-09-12', 50],
      ['avis-budget', '2026-08-03', 25],
      ['avis-budget', '2026-11-27', 25],
      ['rideshare', '2026-10-10', 5],
      ['rideshare', '2026-12-12', 5],
      ['instacart-10', '2026-12-01', 10],
      ['united-club-passes', '2026-11-26', 0],
    ]),
  },
  { accountId: 'prime', design: 'amazon-prime-rewards', ownerId: sam.id, openedOn: '2021-11-02', setUps: {}, uses: [] },
]

export const productOf = (card: CardState) => findProduct(card.design)!
