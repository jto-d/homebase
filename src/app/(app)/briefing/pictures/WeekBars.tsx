import Box from '@mui/material/Box'
import { Row, Stack } from '@/components/ui'
import { fmtDollars, weekdayName } from '@/lib/format'
import { radius } from '@/lib/tokens'
import { Caption, Picture } from './Picture'

const BAR_HEIGHT = 64

export function WeekBars({ days }: { days: readonly { day: string; amount: number }[] }) {
  const most = Math.max(...days.map((d) => d.amount))
  return (
    <Picture label={`By day: ${days.map((d) => `${weekdayName(d.day)} ${fmtDollars(d.amount)}`).join(', ')}.`}>
      <Row align="end" gap={0.5}>
        {days.map(({ day, amount }) => (
          <Stack key={day} align="center" gap={0.5} sx={{ flex: 1, minWidth: 0 }}>
            <Caption strong={amount === most}>{fmtDollars(amount)}</Caption>
            <Box
              sx={{
                width: '100%',
                height: Math.max(2, Math.round((amount / most) * BAR_HEIGHT)),
                bgcolor: amount === most ? 'chart.spent' : 'text.disabled',
                borderTopLeftRadius: amount > 0 ? radius.inner : 0,
                borderTopRightRadius: amount > 0 ? radius.inner : 0,
              }}
            />
            <Caption>{weekdayName(day)[0]}</Caption>
          </Stack>
        ))}
      </Row>
    </Picture>
  )
}
