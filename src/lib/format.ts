import { daysAgo, monthOf, today, type MonthSel } from './date'

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function fmtMoney(amount: number): string {
  return (amount < 0 ? '−' : '') + money.format(Math.abs(amount))
}

export function typedMoney(amount: number): string {
  return amount.toFixed(2)
}

export function fmtDollars(amount: number): string {
  return '$' + Math.round(Math.abs(amount)).toLocaleString('en-US')
}

export function fmtShortMoney(amount: number): string {
  return Number.isInteger(amount) ? fmtDollars(amount) : fmtMoney(amount)
}

export function fmtNet(n: number): string {
  return (n < 0 ? '−' : '') + fmtDollars(n)
}

export function fmtPercent(n: number): string {
  return `${n.toFixed(1)}%`
}

export function fmtPoints(n: number): string {
  return n.toLocaleString('en-US')
}

export function plural(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? '' : 's'}`
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x))
}

export function monthLabel(year: number, month: number): string {
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function monthName({ year, month }: MonthSel): string {
  return monthLabel(year, month).split(' ')[0]
}

export function fmtDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

const NEAR_DAYS = 60

export function fmtNearDay(day: string): string {
  const near = monthOf(day).year === monthOf(today()).year || Math.abs(daysAgo(day)) < NEAR_DAYS
  return near ? fmtDay(day) : `${fmtDay(day)}, ${monthOf(day).year}`
}

export function fmtLongDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function dayHeading(iso: string, withYear: boolean): string {
  const day = new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: withYear ? 'numeric' : undefined,
    timeZone: 'UTC',
  })
  const ago = daysAgo(iso)
  return ago === 0 ? `Today, ${day}` : ago === 1 ? `Yesterday, ${day}` : day
}

function localDay(date: Date): string {
  const now = new Date()
  if (date.toDateString() === now.toDateString()) return 'today'
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  })
}

export function whenUpdated(iso: string): string {
  return `Updated ${localDay(new Date(iso))}`
}

export function whenRan(iso: string): string {
  const ran = new Date(iso)
  const time = ran.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  return `${localDay(ran)} at ${time}`
}

export function weekdayName(day: string): string {
  return new Date(day).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })
}
