import { UserFacingError } from './errors'

export interface MonthSel {
  year: number
  month: number
}

export function today(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function currentMonth(now: Date = new Date()): MonthSel {
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

export function parseDateOnly(input: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    throw new UserFacingError('Pick a date')
  }
  const date = new Date(`${input}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime())) throw new UserFacingError('That date does not exist')
  return date
}

export function isoDay(stored: Date): string {
  return stored.toISOString().slice(0, 10)
}

export function utcToday(): Date {
  return parseDateOnly(isoDay(new Date()))
}

export function daysAgo(iso: string): number {
  return Math.round((parseDateOnly(today()).getTime() - new Date(iso).getTime()) / 86_400_000)
}

export function isoMonth(stored: Date): string {
  return stored.toISOString().slice(0, 7)
}

export function parseMonth(input: string): MonthSel {
  const [year, month] = input.split('-').map(Number)
  return { year, month }
}

export function monthFromParams(params: Record<string, string | string[] | undefined>): MonthSel {
  const year = Number(params.year)
  const month = Number(params.month)
  if (Number.isInteger(year) && Number.isInteger(month) && year >= 2000 && year < 2100 && month >= 1 && month <= 12) {
    return { year, month }
  }
  return currentMonth()
}

export function utcDayOfMonth(stored: Date): number {
  return stored.getUTCDate()
}

export function monthRange({ year, month }: MonthSel): { gte: Date; lt: Date } {
  return {
    gte: new Date(Date.UTC(year, month - 1, 1)),
    lt: new Date(Date.UTC(year, month, 1)),
  }
}

export function dateRange(from: string, to: string): { gte: Date; lt: Date } {
  const gte = parseDateOnly(from)
  const lt = parseDateOnly(to)
  lt.setUTCDate(lt.getUTCDate() + 1)
  if (lt <= gte) throw new UserFacingError('The start date is after the end date')
  return { gte, lt }
}

export function monthOrdinal({ year, month }: MonthSel): number {
  return year * 12 + (month - 1)
}

export function budgetStartOf({ budgetStartYear: year, budgetStartMonth: month }: {
  budgetStartYear: number | null
  budgetStartMonth: number | null
}): MonthSel | null {
  return year != null && month != null ? { year, month } : null
}

export function addMonths(sel: MonthSel, delta: number): MonthSel {
  const next = monthOrdinal(sel) + delta
  return { year: Math.floor(next / 12), month: (next % 12) + 1 }
}

export function daysInMonth({ year, month }: MonthSel): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function maybeCurrentMonth(sel: MonthSel): boolean {
  const now = Date.now()
  const day = 86_400_000
  return [now - day, now + day].some((time) => monthOrdinal(currentMonth(new Date(time))) === monthOrdinal(sel))
}

export function daysElapsed(sel: MonthSel): number {
  const now = new Date()
  const ahead = monthOrdinal(sel) - monthOrdinal(currentMonth(now))
  if (ahead === 0) return now.getDate()
  return ahead < 0 ? daysInMonth(sel) : 0
}

export function monthOf(day: string): MonthSel {
  const [year, month] = day.split('-').map(Number)
  return { year: year!, month: month! }
}

export function dayOf(day: string): number {
  return Number(day.slice(8))
}

export function moveMonths(day: string, by: number, dayOfMonth: number): string {
  const sel = addMonths(monthOf(day), by)
  return isoDay(new Date(Date.UTC(sel.year, sel.month - 1, Math.min(dayOfMonth, daysInMonth(sel)))))
}

export function addDays(day: string, delta: number): string {
  return isoDay(new Date(parseDateOnly(day).getTime() + delta * 86_400_000))
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseDateOnly(to).getTime() - parseDateOnly(from).getTime()) / 86_400_000)
}

export function daysSinceMonday(day: string): number {
  return (parseDateOnly(day).getUTCDay() + 6) % 7
}

export function possibleToday(): string[] {
  const now = Date.now()
  const hour = 3_600_000
  return [...new Set([now - 12 * hour, now, now + 14 * hour].map((time) => isoDay(new Date(time))))]
}

export const EARLIEST_DAY = '1950-01-01'

export function assertPastDay(day: string, earliest: string = EARLIEST_DAY): void {
  if (isoDay(parseDateOnly(day)) !== day) throw new UserFacingError('That date does not exist')
  if (day > possibleToday().at(-1)!) throw new UserFacingError('That date is in the future')
  if (day < earliest) throw new UserFacingError(`That date is too early: the earliest it can be is ${earliest}`)
}

export function shiftMonths(day: string, delta: number): string {
  const target = addMonths(monthOf(day), delta)
  const dayOfMonth = Math.min(utcDayOfMonth(parseDateOnly(day)), daysInMonth(target))
  return isoDay(new Date(Date.UTC(target.year, target.month - 1, dayOfMonth)))
}

export function cycleAround(day: string, anchor: string, months: number): { start: string; end: string } {
  const apart = monthOrdinal(monthOf(day)) - monthOrdinal(monthOf(anchor))
  const guess = Math.floor(apart / months)
  const index = shiftMonths(anchor, guess * months) > day ? guess - 1 : guess
  return {
    start: shiftMonths(anchor, index * months),
    end: addDays(shiftMonths(anchor, (index + 1) * months), -1),
  }
}
