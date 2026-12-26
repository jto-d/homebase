import type { Waiting } from '@/lib/closing'
import { fmtDollars, monthName } from '@/lib/format'
import type { UpdateOf } from '@/lib/updates'
import { MonthLine } from '../pictures/MonthLine'
import { UpdateShell } from './UpdateShell'
import { notCounted } from './waiting'

const about = (amount: number) => fmtDollars(Math.round(Math.abs(amount) / 10) * 10)
const percent = (share: number) => `${Math.round(share * 100)}%`

function headline({ month, left, ending }: UpdateOf<'pace'>): string {
  const name = monthName(month)
  if (Math.round(left) < 0) return `${name} is ${fmtDollars(left)} over budget.`
  if (ending == null) return `${fmtDollars(left)} left to spend in ${name}.`
  if (Math.abs(ending) < 10) return `${name} is on track to end right on budget.`
  return ending > 0
    ? `${name} is on track to end about ${about(ending)} under budget.`
    : `${name} is heading for about ${about(ending)} over budget.`
}

export function MonthPace({ update, waiting }: { update: UpdateOf<'pace'>; waiting: Waiting }) {
  const { month, planned, spent, left, daily, monthGone, ending, basedOn, over } = update
  const isOver = Math.round(left) < 0
  const [worst] = over.toSorted((a, b) => b.by - a.by)
  const why = [
    ending != null && !isOver ? `Based on how the last ${basedOn} months went.` : null,
    worst && over.length === 1 ? `${worst.label} is ${fmtDollars(worst.by)} over.` : null,
    worst && over.length > 1 ? `${over.length} lines are over, most of all ${worst.label} by ${fmtDollars(worst.by)}.` : null,
    notCounted(waiting),
  ]

  return (
    <UpdateShell
      why={why.filter(Boolean).join(' ')}
      below={<MonthLine month={month} daily={daily} planned={planned} end={ending == null ? null : planned - ending} isOver={isOver} />}
    >
      <strong>{headline(update)}</strong> {percent(spent / planned)} is spent and {percent(monthGone)} of the month is gone.
    </UpdateShell>
  )
}
