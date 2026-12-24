import type { MonthSel } from './date'

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function fmtMoney(amount: number): string {
  return money.format(amount)
}

export function fmtDollars(amount: number): string {
  return '$' + Math.round(Math.abs(amount)).toLocaleString('en-US')
}

export function fmtNet(n: number): string {
  return (n < 0 ? '−' : '') + fmtDollars(n)
}

export function plural(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? '' : 's'}`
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
  return monthLabel(year, month).split(' ')[0]!
}

export function fmtDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

export function whenRan(iso: string): string {
  const ran = new Date(iso)
  const time = ran.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const isToday = ran.toDateString() === new Date().toDateString()
  return `${isToday ? 'today' : ran.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at ${time}`
}
