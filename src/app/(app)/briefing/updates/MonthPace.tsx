import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { Row } from '@/components/ui'
import type { Waiting } from '@/lib/closing'
import { clamp01, fmtDollars, monthName, plural } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import type { UpdateOf } from '@/lib/updates'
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
  const { planned, spent, left, monthGone, daysLeft, ending, basedOn, over } = update
  const isOver = Math.round(left) < 0
  const [worst] = over.toSorted((a, b) => b.by - a.by)
  const why = [
    ending != null && !isOver ? `Based on how the last ${basedOn} months went.` : null,
    worst && over.length === 1 ? `${worst.label} is ${fmtDollars(worst.by)} over.` : null,
    worst && over.length > 1 ? `${over.length} lines are over, most of all ${worst.label} by ${fmtDollars(worst.by)}.` : null,
    notCounted(waiting),
  ]
  const label = { color: 'text.secondary', ...tabularNums }

  return (
    <UpdateShell
      why={why.filter(Boolean).join(' ')}
      evidence={
        <Box sx={{ pt: 1 }}>
          <Box sx={{ position: 'relative', height: 8, borderRadius: radius.pill, bgcolor: 'background.control' }}>
            <Box
              sx={{
                height: '100%',
                width: `${clamp01(spent / planned) * 100}%`,
                borderRadius: radius.pill,
                bgcolor: isOver ? 'chart.over' : 'chart.spent',
              }}
            />
            <Box sx={{ position: 'absolute', top: -4, bottom: -4, left: `${monthGone * 100}%`, width: '2px', bgcolor: 'text.primary' }} />
          </Box>
          <Row justify="between" gap={2} sx={{ pt: 1 }}>
            <Typography variant="label" sx={label}>
              {fmtDollars(spent)} of {fmtDollars(planned)} spent
            </Typography>
            <Typography variant="label" sx={label}>
              {plural(daysLeft, 'day')} to go
            </Typography>
          </Row>
        </Box>
      }
    >
      <strong>{headline(update)}</strong> {percent(spent / planned)} is spent and {percent(monthGone)} of the month is gone.
    </UpdateShell>
  )
}
