export type AccountKind = 'cash' | 'investment' | 'credit'

export const ACCOUNT_TYPES = [
  { name: '401(k)', kind: 'investment', icon: 'piggyBank' },
  { name: 'IRA', kind: 'investment', icon: 'piggyBank' },
  { name: 'Brokerage', kind: 'investment', icon: 'trendingUp' },
  { name: 'HSA', kind: 'investment', icon: 'heartPulse' },
  { name: 'Checking', kind: 'cash', icon: 'landmark' },
  { name: 'Savings', kind: 'cash', icon: 'landmark' },
  { name: 'Cash', kind: 'cash', icon: 'banknote' },
  { name: 'Credit card', kind: 'credit', icon: 'creditCard' },
] as const satisfies { name: string; kind: AccountKind; icon: string }[]

export type AccountType = (typeof ACCOUNT_TYPES)[number]['name']

export const ACCOUNT_TYPE_NAMES = ACCOUNT_TYPES.map((t) => t.name)

export const MAX_BALANCE = 999_999_999_999

export function accountKind(type: string): AccountKind {
  return ACCOUNT_TYPES.find((t) => t.name === type)?.kind ?? 'cash'
}

export function signedBalance(type: string, amount: number): number {
  return accountKind(type) === 'credit' ? 0 - amount : amount
}
