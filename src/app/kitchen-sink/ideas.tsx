import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { toast } from 'sonner'
import { ListRow, Row, Stack, SurfaceCard } from '@/components/ui'
import { fmtDollars, fmtMoney } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import { palette } from '@/lib/tokens'
import { Update } from './Update'

const sample = () => toast('This is an idea, so the button does nothing yet.')

export function SettleUp() {
  return (
    <Update why="Mostly rent and groceries. You last settled up on Dec 10." action="Settle up" onAction={sample}>
      <strong>Sam owes you {fmtMoney(184.2)}.</strong>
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
