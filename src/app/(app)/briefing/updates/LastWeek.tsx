import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { Row, Stack } from '@/components/ui'
import type { Waiting } from '@/lib/closing'
import { fmtDollars, weekdayName } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import type { UpdateOf } from '@/lib/updates'
import { UpdateShell } from './UpdateShell'
import { notCounted } from './waiting'

const BAR_HEIGHT = 64

function compared(total: number, before: number | null): string {
  if (before == null) return 'Monday to Sunday.'
  const change = Math.round(total) - Math.round(before)
  if (change === 0) return 'the same as the week before.'
  return `${fmtDollars(change)} ${change < 0 ? 'less' : 'more'} than the week before.`
}

export function LastWeek({ update, waiting }: { update: UpdateOf<'week'>; waiting: Waiting }) {
  const { total, before, days, count, biggest } = update
  const most = Math.max(...days.map((d) => d.amount))
  const why = [
    `${count === 1 ? 'It was all' : 'The biggest charge was'} ${biggest.merchant} on ${weekdayName(biggest.day)}${count === 1 ? '' : `, ${fmtDollars(biggest.amount)}`}.`,
    notCounted(waiting),
  ]

  return (
    <UpdateShell
      why={why.filter(Boolean).join(' ')}
      evidence={
        <Row align="end" gap={1} sx={{ pt: 1.5 }}>
          {days.map(({ day, amount }) => (
            <Stack key={day} align="center" gap={0.5} sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="note" sx={{ color: 'text.secondary', ...tabularNums }}>
                {fmtDollars(amount)}
              </Typography>
              <Box
                sx={{
                  width: '100%',
                  height: Math.max(2, Math.round((amount / most) * BAR_HEIGHT)),
                  bgcolor: amount === most ? 'chart.spent' : 'divider',
                  borderTopLeftRadius: amount > 0 ? radius.inner : 0,
                  borderTopRightRadius: amount > 0 ? radius.inner : 0,
                }}
              />
              <Typography variant="note" sx={{ color: 'text.secondary' }}>
                {weekdayName(day).slice(0, 3)}
              </Typography>
            </Stack>
          ))}
        </Row>
      }
    >
      <strong>{fmtDollars(total)} spent last week,</strong> {compared(total, before)}
    </UpdateShell>
  )
}
