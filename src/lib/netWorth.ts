import { sumMoney, toCents } from './budget'
import { addDays, daysBetween } from './date'

export interface BalanceHistory {
  days: string[]
  accounts: { id: string; ownerId: string | null; balances: (number | null)[] }[]
}

interface CurrentBalance {
  id: string
  name: string
  balance: number
}

interface Line {
  id: string
  cents: (number | null)[]
}

const RANGES = [
  { value: '1M', days: 30, words: 'in 30 days' },
  { value: '3M', days: 91, words: 'in 3 months' },
  { value: '1Y', days: 365, words: 'in a year' },
] as const

export const DEFAULT_RANGE = '3M'
const ALL = 'All'
const FIRST_WEEK = 6

function linesOf(history: BalanceHistory, current: readonly CurrentBalance[], today: string): { days: string[]; lines: Line[] } {
  const past = history.days.filter((day) => day < today)
  const byId = new Map<string, Line>()
  for (const { id, balances } of history.accounts) {
    const line = byId.get(id) ?? { id, cents: past.map(() => null) }
    line.cents = line.cents.map((cents, i) => (balances[i] == null ? cents : toCents(balances[i])))
    byId.set(id, line)
  }
  for (const { id } of current) if (!byId.has(id)) byId.set(id, { id, cents: past.map(() => null) })
  const now = new Map(current.map((a) => [a.id, toCents(a.balance)]))
  const lines = [...byId.values()].map(({ id, cents }) => ({ id, cents: [...cents, now.get(id) ?? null] }))
  const first = [...past, today].findIndex((_, i) => lines.some((l) => l.cents[i] != null))
  return { days: [...past, today].slice(first), lines: lines.map(({ id, cents }) => ({ id, cents: cents.slice(first) })) }
}

function smoothed(lines: readonly Line[], length: number): number[] {
  const values = Array.from({ length }, () => 0)
  let offset = 0
  for (let i = length - 1; i >= 0; i--) {
    let total = 0
    for (const { cents } of lines) {
      const now = cents[i]
      const next = i + 1 < length ? cents[i + 1] : now
      total += now ?? 0
      if (now == null && next != null) offset += next
      if (now != null && next == null) offset -= now
    }
    values[i] = (total + offset) / 100
  }
  return values
}

export function balanceTrend(history: BalanceHistory, current: readonly CurrentBalance[], today: string, range: string) {
  const { days, lines } = linesOf(history, current, today)
  const values = smoothed(lines, days.length)
  const first = days[0]!
  const span = daysBetween(first, today)

  const fits = RANGES.filter((r) => r.days < span)
  const picked = range === ALL ? undefined : (fits.find((r) => r.value === range) ?? fits.at(-1))
  const start = picked ? days.findLastIndex((day) => day <= addDays(today, -picked.days)) : 0
  const shown = { days: days.slice(start), values: values.slice(start) }
  const inRange = lines.map(({ id, cents }) => ({ id, cents: cents.slice(start) }))

  const added = inRange.flatMap(({ id, cents }) => {
    const at = cents.findIndex((c) => c != null)
    return at > 0 && cents.at(-1) != null ? [{ name: current.find((a) => a.id === id)!.name, day: shown.days[at]!, amount: cents[at]! / 100 }] : []
  })
  const removed = inRange.flatMap(({ cents }) => {
    const at = cents.findLastIndex((c) => c != null)
    return cents[0] != null && cents.at(-1) == null ? [{ day: shown.days[at + 1]!, amount: cents[at]! / 100 }] : []
  })

  return {
    ...shown,
    end: span < FIRST_WEEK ? addDays(first, FIRST_WEEK) : today,
    firstWeek: span < FIRST_WEEK,
    span,
    change: sumMoney([values.at(-1)!, -values[start]!], (v) => v),
    since: picked ? null : first,
    words: picked?.words ?? null,
    added: added.filter((a) => a.amount !== 0),
    removed: removed.filter((a) => a.amount !== 0),
    range: picked?.value ?? ALL,
    ranges: fits.length === 0 ? [] : [...fits.map((r) => r.value), ALL],
  }
}

export type BalanceTrend = ReturnType<typeof balanceTrend>
