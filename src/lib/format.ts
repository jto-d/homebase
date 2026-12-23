const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function fmtMoney(amount: number): string {
  return money.format(amount)
}

export function fmtDollars(amount: number): string {
  return '$' + Math.round(Math.abs(amount)).toLocaleString('en-US')
}

export function fmtSigned(amount: number): string {
  return (amount < 0 ? '−' : '+') + '$' + Math.round(Math.abs(amount)).toLocaleString('en-US')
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

export function fmtDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}
