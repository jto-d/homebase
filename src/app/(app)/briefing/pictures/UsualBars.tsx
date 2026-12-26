import Box from '@mui/material/Box'
import { Row, Stack } from '@/components/ui'
import { fmtDollars } from '@/lib/format'
import { radius } from '@/lib/tokens'
import { Caption, Picture } from './Picture'

export function UsualBars({ spent, usual }: { spent: number; usual: number }) {
  const most = Math.max(spent, usual)
  const bars = [
    { name: 'Usually by now', amount: usual, strong: false },
    { name: 'This month', amount: spent, strong: true },
  ]
  return (
    <Picture label={`${fmtDollars(spent)} this month, usually ${fmtDollars(usual)} by now.`}>
      <Stack gap={1.25}>
        {bars.map(({ name, amount, strong }) => (
          <Stack key={name} gap={0.5}>
            <Row justify="between">
              <Caption>{name}</Caption>
              <Caption strong={strong}>{fmtDollars(amount)}</Caption>
            </Row>
            <Box
              sx={{
                height: 12,
                width: `${(amount / most) * 100}%`,
                bgcolor: strong ? 'chart.spent' : 'text.disabled',
                borderTopRightRadius: radius.inner,
                borderBottomRightRadius: radius.inner,
              }}
            />
          </Stack>
        ))}
      </Stack>
    </Picture>
  )
}
