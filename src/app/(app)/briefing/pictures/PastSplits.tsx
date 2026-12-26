import Box from '@mui/material/Box'
import { Row, Stack } from '@/components/ui'
import { radius } from '@/lib/tokens'
import { Caption, Picture } from './Picture'

const MOST = 10

export function PastSplits({ splits, whose }: { splits: readonly { partnerPercent: number; count: number }[]; whose: string }) {
  const past = splits.flatMap(({ partnerPercent, count }) => Array<number>(count).fill(100 - partnerPercent))
  const size = past.length > MOST ? 14 : 22
  return (
    <Picture label={`${whose} share in ${past.length} past charges: ${splits.map((s) => `${Math.round(100 - s.partnerPercent)}% in ${s.count}`).join(', ')}.`}>
      <Stack gap={1}>
        <Row gap={0.75} wrap>
          {past.map((share, i) => (
            <Box
              key={i}
              sx={{
                width: size,
                height: size,
                borderRadius: radius.pill,
                border: '1px solid',
                borderColor: 'chart.spent',
                color: 'chart.spent',
                backgroundImage: `conic-gradient(currentColor ${share}%, transparent 0)`,
              }}
            />
          ))}
        </Row>
        <Caption>{whose} share before</Caption>
      </Stack>
    </Picture>
  )
}
