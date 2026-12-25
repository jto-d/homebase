import Box from '@mui/material/Box'
import { Dot, Row } from '@/components/ui'
import { fmtDay, fmtNearDay } from '@/lib/format'
import { truncate } from '@/lib/sx'
import type { TrackedSubscription } from '@/lib/subscriptions'

export function NextCharge({ sub }: { sub: TrackedSubscription }) {
  if (!sub.late) return fmtNearDay(sub.next)
  return (
    <Row inline gap={0.75} sx={{ minWidth: 0, maxWidth: '100%', verticalAlign: 'bottom' }}>
      <Dot size={6} color={sub.missing ? 'chart.warning' : 'text.disabled'} />
      <Box component="span" sx={truncate}>
        {sub.missing ? `No ${fmtDay(sub.next)} charge` : `Due ${fmtDay(sub.next)}`}
      </Box>
    </Row>
  )
}
