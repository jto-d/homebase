import type { Waiting } from '@/lib/closing'
import { fmtDollars, weekdayName } from '@/lib/format'
import type { UpdateOf } from '@/lib/updates'
import { WeekBars } from '../pictures/WeekBars'
import { UpdateShell } from './UpdateShell'
import { notCounted } from './waiting'

function compared(total: number, before: number | null): string {
  if (before == null) return 'Monday to Sunday.'
  const change = Math.round(total) - Math.round(before)
  if (change === 0) return 'the same as the week before.'
  return `${fmtDollars(change)} ${change < 0 ? 'less' : 'more'} than the week before.`
}

export function LastWeek({ update, waiting }: { update: UpdateOf<'week'>; waiting: Waiting }) {
  const { total, before, days, count, biggest } = update
  const why = [
    `${count === 1 ? 'It was all' : 'The biggest charge was'} ${biggest.merchant} on ${weekdayName(biggest.day)}${count === 1 ? '' : `, ${fmtDollars(biggest.amount)}`}.`,
    notCounted(waiting),
  ]

  return (
    <UpdateShell
      why={why.filter(Boolean).join(' ')}
      picture={<WeekBars days={days} />}
    >
      <strong>{fmtDollars(total)} spent last week,</strong> {compared(total, before)}
    </UpdateShell>
  )
}
