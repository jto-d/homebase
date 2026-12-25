import { fmtDollars, fmtNearDay, fmtNet } from '@/lib/format'
import type { BalanceTrend } from '@/lib/netWorth'

export function changeWords({ change, words, since, span }: BalanceTrend): string {
  const over = words ?? (span === 1 ? 'since yesterday' : `since ${fmtNearDay(since!)}`)
  if (Math.round(change) === 0) return `No change ${over}`
  return `${change > 0 ? 'Up' : 'Down'} ${fmtDollars(change)} ${over}`
}

export function smoothedNote({ added, removed }: BalanceTrend): string | null {
  const [one] = added
  const parts = [
    added.length === 1 && `${one!.name} was added ${fmtNearDay(one!.day)}. Days before that assume the same ${fmtNet(one!.amount)}.`,
    added.length > 1 && `You added ${added.length} accounts. Days before that assume the balance each started with.`,
    removed.length === 1 && `An account was deleted ${fmtNearDay(removed[0]!.day)}, so its last ${fmtNet(removed[0]!.amount)} is left out of earlier days.`,
    removed.length > 1 && `${removed.length} accounts were deleted, so their last balances are left out of earlier days.`,
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(' ') : null
}
