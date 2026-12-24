import { sumMoney } from '@/lib/budget'
import { daysBetween, isoDay, today } from '@/lib/date'
import { capitalize, whenUpdated } from '@/lib/format'
import { firstName } from '@/lib/members'
import { BALANCE_OLD_DAYS } from '@/lib/updates'
import type { Member } from '@/components/MemberAvatar'
import type { Account } from '@/server/accounts'
import type { Bank } from '@/server/plaid'

const KINDS = [
  { kind: 'cash', label: 'Cash', icon: 'landmark' },
  { kind: 'investment', label: 'Investments', icon: 'trendingUp' },
  { kind: 'credit', label: 'Credit cards', icon: 'creditCard' },
] as const

export const totalOf = (accounts: Account[]) => sumMoney(accounts, (a) => a.balance)

export function groupByKind(accounts: Account[]) {
  return KINDS.map((k) => ({ ...k, items: accounts.filter((a) => a.kind === k.kind) })).filter((g) => g.items.length > 0)
}

export function groupByOwner(accounts: Account[], members: Member[], meId: string) {
  return [
    ...members.map((m) => ({ label: m.id === meId ? 'You' : firstName(m), items: accounts.filter((a) => a.ownerId === m.id) })),
    { label: 'Joint', items: accounts.filter((a) => a.ownerId === null) },
  ].filter((g) => g.items.length > 0)
}

export function whereHeld({ name, kind, subtype, institutionName, mask }: Account): string {
  if (institutionName) return mask ? `${institutionName} •${mask}` : institutionName
  const named = !subtype || kind === 'credit' || name.toLowerCase().includes(subtype.toLowerCase())
  return named ? 'Entered by hand' : capitalize(subtype)
}

export const daysSinceTyped = (typedAt: string) => daysBetween(isoDay(new Date(typedAt)), today())

export function oldSince(account: Account, banks: Bank[]): string | null {
  if (account.typedAt) {
    return daysSinceTyped(account.typedAt) < BALANCE_OLD_DAYS ? null : whenUpdated(account.typedAt)
  }
  const bank = banks.find((b) => b.id === account.bankId)
  return bank?.syncError && bank.lastSyncedAt ? whenUpdated(bank.lastSyncedAt) : null
}
