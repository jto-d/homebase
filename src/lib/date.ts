import { UserFacingError } from './errors'

export interface MonthSel {
  year: number
  month: number
}

export function today(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function currentMonth(now: Date = new Date()): MonthSel {
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

export function parseDateOnly(input: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    throw new UserFacingError('Date must look like 2026-08-09')
  }
  const date = new Date(`${input}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime())) throw new UserFacingError('That date does not exist')
  return date
}

export function isoDay(stored: Date): string {
  return stored.toISOString().slice(0, 10)
}

export function daysAgo(iso: string, now: Date = new Date()): number {
  return Math.round((parseDateOnly(today(now)).getTime() - new Date(iso).getTime()) / 86_400_000)
}

export function isoMonth(stored: Date): string {
  return stored.toISOString().slice(0, 7)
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

export function addMonths(sel: MonthSel, delta: number): MonthSel {
  const next = monthOrdinal(sel) + delta
  return { year: Math.floor(next / 12), month: (next % 12) + 1 }
}

export function daysInMonth({ year, month }: MonthSel): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function maybeCurrentMonth(sel: MonthSel, now: number = Date.now()): boolean {
  const day = 86_400_000
  return [now - day, now + day].some((time) => monthOrdinal(currentMonth(new Date(time))) === monthOrdinal(sel))
}

export function daysElapsed(sel: MonthSel, now: Date = new Date()): number {
  const ahead = monthOrdinal(sel) - monthOrdinal(currentMonth(now))
  if (ahead === 0) return now.getDate()
  return ahead < 0 ? daysInMonth(sel) : 0
}
