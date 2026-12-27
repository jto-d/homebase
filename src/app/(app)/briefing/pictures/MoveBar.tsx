import Box from '@mui/material/Box'
import { Dot, Row, Stack } from '@/components/ui'
import { sumMoney } from '@/lib/budget'
import { fmtDollars } from '@/lib/format'
import { radius } from '@/lib/tokens'
import { Caption, Picture } from './Picture'

const SHADES = ['chart.spent', 'chart.second', 'chart.third']

export function MoveBar({ moves }: { moves: readonly { label: string; amount: number }[] }) {
  const biggest = moves.toSorted((a, b) => b.amount - a.amount)
  const others = biggest.slice(SHADES.length - 1)
  const parts =
    others.length > 1
      ? [...biggest.slice(0, SHADES.length - 1), { label: `${others.length} others`, amount: sumMoney(others, (m) => m.amount) }]
      : biggest
  return (
    <Picture label={`${moves.map((m) => `${fmtDollars(m.amount)} to ${m.label}`).join(', ')}.`}>
      <Row gap={0.25} sx={{ height: 24, borderRadius: radius.inner, overflow: 'hidden' }}>
        {parts.map((p, i) => (
          <Box key={p.label} sx={{ flex: `${p.amount} 0 0`, height: '100%', bgcolor: SHADES[i] }} />
        ))}
      </Row>
      <Stack gap={0.5} sx={{ pt: 1 }}>
        {parts.map((p, i) => (
          <Row key={p.label} gap={0.75}>
            <Dot size={8} color={SHADES[i]} />
            <Caption>{p.label}</Caption>
            <Box sx={{ ml: 'auto' }}>
              <Caption strong>{fmtDollars(p.amount)}</Caption>
            </Box>
          </Row>
        ))}
      </Stack>
    </Picture>
  )
}
