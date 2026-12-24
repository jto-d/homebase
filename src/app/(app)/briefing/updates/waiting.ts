import { sumMoney } from '@/lib/budget'
import type { Waiting } from '@/lib/closing'
import { fmtDollars, plural } from '@/lib/format'

export function waitingBetween(charges: readonly { date: string; amount: number }[], from: string, to: string): Waiting {
  const list = charges.filter((c) => c.date >= from && c.date <= to)
  return { count: list.length, total: sumMoney(list, (c) => c.amount) }
}

export function notCounted({ count, total }: Waiting): string | null {
  if (count === 0) return null
  return `${plural(count, 'charge')} worth ${fmtDollars(total)} ${count === 1 ? 'isn’t' : 'aren’t'} counted until approved.`
}
