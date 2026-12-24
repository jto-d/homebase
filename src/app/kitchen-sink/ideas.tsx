import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { toast } from 'sonner'
import { ListRow, ProgressBar, Row, Stack, SurfaceCard } from '@/components/ui'
import { fmtDollars, fmtMoney } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import { palette, radius } from '@/lib/tokens'
import { Update } from './Update'

const sample = () => toast('This is an idea, so the button does nothing yet.')

export function MonthPace() {
  return (
    <Update
      why="At this pace December ends about $200 under. Restaurants is the only category over, by $38."
      evidence={
        <Box sx={{ position: 'relative', pt: 1, pb: 0.5 }}>
          <ProgressBar value={0.71} color="chart.spent" />
          <Box sx={{ position: 'absolute', top: 2, height: 20, left: '77%', width: '2px', bgcolor: 'text.primary' }} />
          <Row justify="between" sx={{ pt: 1 }}>
            <Typography variant="label" sx={{ color: 'text.secondary', ...tabularNums }}>
              {fmtDollars(1846)} spent
            </Typography>
            <Typography variant="label" sx={{ color: 'text.secondary', ...tabularNums }}>
              {fmtDollars(754)} left, 7 days to go
            </Typography>
          </Row>
        </Box>
      }
    >
      <strong>You’re a little under budget.</strong> 71% is spent and 77% of the month is gone.
    </Update>
  )
}

export function LastWeek() {
  const days = [
    ['Mon', 24], ['Tue', 58], ['Wed', 12], ['Thu', 0], ['Fri', 188], ['Sat', 96], ['Sun', 34],
  ] as const
  return (
    <Update
      why="Sushi House on Friday was almost half of it."
      evidence={
        <Row align="end" gap={1} sx={{ pt: 1.5 }}>
          {days.map(([day, spent]) => (
            <Stack key={day} gap={0.5} sx={{ flex: 1, alignItems: 'center' }}>
              <Typography variant="note" sx={{ color: 'text.secondary', ...tabularNums }}>
                {fmtDollars(spent)}
              </Typography>
              <Box sx={{ width: '100%', height: Math.max(2, (spent / 188) * 64), bgcolor: day === 'Fri' ? 'chart.spent' : 'divider', borderTopLeftRadius: radius.inner, borderTopRightRadius: radius.inner }} />
              <Typography variant="note" sx={{ color: 'text.secondary' }}>
                {day}
              </Typography>
            </Stack>
          ))}
        </Row>
      }
    >
      <strong>You spent {fmtDollars(412)} last week,</strong> {fmtDollars(65)} less than the week before.
    </Update>
  )
}

export function OverTrend() {
  return (
    <Update why="Most of the rise is three more trips to Corner Market, not higher prices." action="See the charges" onAction={sample}>
      <strong>Groceries are running high.</strong> {fmtDollars(446)} so far, against a usual {fmtDollars(370)} by this
      day of the month.
    </Update>
  )
}

export function PriceChange() {
  return (
    <Update why="It was $65.00 in each of the last 8 months." action="Tell your agent" onAction={sample}>
      <strong>Fiber Co went up {fmtMoney(7)} a month.</strong> December’s charge was {fmtMoney(72)}.
    </Update>
  )
}

export function SettleUp() {
  return (
    <Update why="Mostly rent and groceries. You last settled up on Dec 10." action="Settle up" onAction={sample}>
      <strong>Sam owes you {fmtMoney(184.2)}.</strong>
    </Update>
  )
}

export function CloseMonth() {
  return (
    <Update
      why="Move $120 to Roth IRA, as planned. Move $212 to Emergency Fund, left over."
      action="Mark as moved"
      onAction={sample}
    >
      <strong>November ended {fmtDollars(212)} under.</strong> You have {fmtDollars(332)} to move to savings.
    </Update>
  )
}

export function StaleBalance() {
  return (
    <Update why="Your bank can’t update this one, so the total on Accounts may be off." action="Update balance" onAction={sample}>
      <strong>Your HSA balance is 34 days old.</strong> It was {fmtMoney(3420)} on Nov 20.
    </Update>
  )
}

export function UpcomingBills() {
  const bills = [
    ['City Power', 'Dec 27, usually $90 to $110', 98],
    ['Iron Gym', 'Dec 28', 45],
    ['Music Family Plan', 'Dec 30, split 50/50', 16.99],
  ] as const
  return (
    <Update
      why="After these, about $594 of this month’s budget is still free."
      evidence={
        <Box sx={{ pt: 0.75 }}>
          <SurfaceCard>
            {bills.map(([name, when, amount], i) => (
              <ListRow key={name} last={i === bills.length - 1} justify="between" gap={1.5}>
                <Stack gap={0.25}>
                  <Typography variant="bodyStrong">{name}</Typography>
                  <Typography variant="label" sx={{ color: 'text.secondary' }}>
                    {when}
                  </Typography>
                </Stack>
                <Typography variant="bodyStrong" sx={tabularNums}>
                  {fmtMoney(amount)}
                </Typography>
              </ListRow>
            ))}
          </SurfaceCard>
        </Box>
      }
    >
      <strong>Three bills are due before January,</strong> about {fmtDollars(160)} in all.
    </Update>
  )
}

export function Refund() {
  return (
    <Update why="It matches your $132.60 charge on Dec 20, which you split 50/50, so Sam gets half back too." action="Apply refund" onAction={sample}>
      <strong>Hardware Store refunded {fmtMoney(132.6)}.</strong>
    </Update>
  )
}

export function Payday() {
  return (
    <Update why="That’s $140 more than the income in your budget." action="Update income" onAction={sample}>
      <strong>Your paycheck arrived.</strong> {fmtMoney(3240)} landed in Checking on Dec 23.
    </Update>
  )
}

export function NetWorth() {
  const points = [51.2, 51.0, 51.9, 52.4, 52.1, 53.0, 52.8, 53.7, 54.1, 54.6]
  const line = points.map((p, i) => `${(i / (points.length - 1)) * 300},${50 - ((p - 51) / 3.6) * 44}`).join(' ')
  return (
    <Update
      why="Investments grew $2,100 and you saved $1,300."
      evidence={
        <Box sx={{ pt: 1 }}>
          <Box component="svg" viewBox="0 0 300 56" preserveAspectRatio="none" aria-hidden sx={{ display: 'block', width: '100%', height: 56 }}>
            <polyline points={line} fill="none" stroke={palette.chart.spent} strokeWidth={2} vectorEffect="non-scaling-stroke" />
          </Box>
          <Row justify="between" sx={{ pt: 0.5 }}>
            <Typography variant="label" sx={{ color: 'text.secondary' }}>
              Nov 24
            </Typography>
            <Typography variant="label" sx={{ color: 'text.secondary' }}>
              Today
            </Typography>
          </Row>
        </Box>
      }
    >
      <strong>Together you’re worth {fmtDollars(54600)},</strong> up {fmtDollars(3400)} in 30 days.
    </Update>
  )
}
