import Link from 'next/link'
import Box from '@mui/material/Box'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { Row } from '@/components/ui'
import { today, type MonthSel } from '@/lib/date'
import { fmtDollars, monthName } from '@/lib/format'
import { hasShare, monthTotal, trackSubscriptions, type SubscriptionData } from '@/lib/subscriptions'
import { COARSE, HOVER, tabularNums, TOUCH_SIZE } from '@/lib/sx'
import { icon, radius } from '@/lib/tokens'
import { focusRing } from '../navItems'

export function SubscriptionsLine({ data, month, ownerId }: { data: SubscriptionData; month: MonthSel; ownerId: string }) {
  const active = trackSubscriptions(data, today()).filter((s) => !s.cancelledOn && hasShare(s, ownerId))
  const none = active.length === 0

  return (
    <Box
      component={Link}
      href={`/subscriptions?ownerId=${ownerId}`}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        minHeight: 36,
        [COARSE]: { minHeight: TOUCH_SIZE },
        mx: -1,
        px: 1,
        borderRadius: radius.control,
        typography: 'body',
        color: 'text.primary',
        textDecoration: 'none',
        [HOVER]: { '&:hover': { bgcolor: 'hover.row' } },
        '&:active': { bgcolor: 'hover.control' },
        ...tabularNums,
        ...focusRing,
      }}
    >
      <Box component="span" sx={{ color: 'text.secondary' }}>
        {none ? 'Subscriptions' : `All ${monthName(month)} subscriptions`}
      </Box>
      <Row component="span" gap={0.25}>
        {none ? 'Add yours' : fmtDollars(monthTotal(active, ownerId, month))}
        <ChevronRightIcon sx={{ fontSize: icon.md, color: 'text.tertiary', mr: -0.5 }} />
      </Row>
    </Box>
  )
}
