import type { Member } from '@/components/MemberAvatar'
import { CARD_CATALOG } from '@/lib/cardCatalog'
import type { Account } from '@/server/accounts'
import type { SampleCard, SampleUse } from './model'

export const TODAY = '2026-12-25'

export const jack: Member = { id: 'jack', name: 'Jack', email: 'jack@example.com', color: 'teal' }
export const christina: Member = { id: 'christina', name: 'Christina', email: 'christina@example.com', color: 'amber' }

const product = (slug: string) => CARD_CATALOG.find((p) => p.slug === slug)!

let useNumber = 0
const used = (perkKey: string, amount: number, days: string[], viaAgent = false): SampleUse[] =>
  days.map((day) => ({ id: `use-${++useNumber}`, perkKey, amount, day, viaAgent }))

const card = (
  slug: string,
  ownerId: string,
  openedOn: string | null,
  enrolled: Record<string, string> = {},
  uses: SampleUse[] = []
): SampleCard => ({ id: `${ownerId}-${slug}`, product: product(slug), ownerId, openedOn, enrolled, uses })

export const EVERYDAY: SampleCard[] = [
  card('united-quest', jack.id, '2024-06-02', { rideshare: '2026-01-09', 'award-discount-anniversary': '2025-06-02' }, [
    ...used('united-travel', 120, ['2026-09-03']),
    ...used('rideshare', 8, ['2026-06-20', '2026-08-02', '2026-10-11', '2026-11-28']),
    ...used('avis-budget', 40, ['2026-08-16']),
  ]),
  card('chase-aeroplan', jack.id, '2025-02-20', {}, [
    ...used('air-canada', 50, ['2026-05-11']),
    ...used('peacock', 3, ['2026-10-04', '2026-11-04', '2026-12-04']),
  ]),
  card('chase-sapphire-preferred', jack.id, '2023-03-14', { dashpass: '2026-09-12' }, [
    ...used('doordash-monthly', 10, ['2026-09-12', '2026-10-08']),
    ...used('doordash-monthly', 10, ['2026-11-19'], true),
    ...used('chase-travel-hotel', 62, ['2026-07-18']),
  ]),
  card('chase-ink-cash', jack.id, '2025-08-11', { 'instacart-plus': '2026-11-02' }, used('instacart-20', 20, ['2026-11-14'], true)),
  card('united-gateway', jack.id, '2022-01-28'),
  card('bofa-customized-cash', jack.id, '2019-05-06'),
  card('united-explorer', christina.id, null, {}, [
    ...used('united-hotels', 50, ['2026-09-26']),
    ...used('united-club-passes', 0, ['2026-10-30']),
  ]),
  card('chase-sapphire-preferred', christina.id, '2024-10-05', {}, used('chase-travel-hotel', 100, ['2026-11-21'])),
  card('amazon-prime-rewards', christina.id, '2021-11-30'),
]

export const USED_UP: SampleCard[] = [
  card('chase-sapphire-preferred', jack.id, '2023-03-14', { dashpass: '2026-09-12', 'apple-tv': '2026-10-01' }, [
    ...used('doordash-monthly', 10, ['2026-10-08', '2026-11-19', '2026-12-03'], true),
    ...used('chase-travel-hotel', 100, ['2026-07-18']),
    ...used('trusted-traveler', 120, ['2025-04-02']),
  ]),
  card('amazon-prime-rewards', christina.id, '2021-11-30'),
]

export interface Unnamed {
  id: string
  name: string
  mask: string
  ownerId: string
  guess: string
}

const unnamed = (name: string, mask: string, ownerId: string, guess = ''): Unnamed => ({ id: mask, name, mask, ownerId, guess })

export const NOT_SET_UP: Unnamed[] = [
  unnamed('Ink Business Cash', '0101', jack.id, 'chase-ink-cash'),
  unnamed('Aeroplan', '0102', jack.id, 'chase-aeroplan'),
  unnamed('United Gateway', '0103', jack.id, 'united-gateway'),
  unnamed('CSP', '0104', jack.id, 'chase-sapphire-preferred'),
  unnamed('United Quest', '0105', jack.id, 'united-quest'),
  unnamed('Customized Cash Rewards Visa Signature', '0106', jack.id, 'bofa-customized-cash'),
  unnamed('CREDIT CARD', '0107', christina.id),
  unnamed('CREDIT CARD', '0108', christina.id),
  unnamed('CREDIT CARD', '0109', christina.id),
]

export const newCard = (slug: string, ownerId: string, id: string): SampleCard => ({ ...card(slug, ownerId, null), id })

const account = (id: string, name: string, kind: Account['kind'], ownerId: string | null, balance: number, institutionName: string) =>
  ({ id, name, kind, ownerId, balance, institutionName, mask: '0000', subtype: null, holdings: [], typedAt: null, bankId: 'bank' }) as unknown as Account

export const ACCOUNTS: Account[] = [
  account('a1', 'Joint checking', 'cash', null, 8240, 'Chase'),
  account('a2', 'Emergency fund', 'cash', jack.id, 15300, 'Ally'),
  account('a3', '401k', 'investment', jack.id, 61200, 'Fidelity'),
  account('a4', 'Roth IRA', 'investment', christina.id, 28450, 'Vanguard'),
  account('a5', 'United Quest', 'credit', jack.id, -1312, 'Chase'),
  account('a6', 'Sapphire Preferred', 'credit', christina.id, -486, 'Chase'),
]
