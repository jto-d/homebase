import Link from 'next/link'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { Dot, Row } from '@/components/ui'
import type { Closing, Waiting } from '@/lib/closing'
import { addMonths, type MonthSel } from '@/lib/date'
import { fmtDollars, monthName, plural } from '@/lib/format'
import { HOVER, tabularNums } from '@/lib/sx'
import { icon, motion } from '@/lib/tokens'
import { focusRing } from '../navItems'
import { ROW } from './BudgetList'

const line = {
  border: 0,
  borderStyle: 'solid',
  borderColor: 'divider',
  borderTopWidth: { xs: '1px', md: 0 },
  borderBottomWidth: { xs: 0, md: '1px' },
}

const noticeRow = {
  display: 'flex',
  alignItems: 'center',
  gap: 1.25,
  width: '100%',
  ...ROW,
  px: 2.5,
  ...line,
  bgcolor: 'transparent',
  color: 'text.secondary',
  typography: 'body',
  fontFamily: 'inherit',
  textAlign: 'left',
  textDecoration: 'none',
  cursor: 'pointer',
  transition: `color ${motion.fast}`,
  [HOVER]: { '&:hover': { color: 'text.primary' } },
  '&:active': { bgcolor: 'hover.control' },
  ...tabularNums,
  ...focusRing,
}

function Mark() {
  return (
    <Box sx={{ width: 16, flex: 'none', display: 'grid', placeItems: 'center' }}>
      <Dot size={6} color="chart.warning" />
    </Box>
  )
}

function overUnder(result: number): string {
  return Math.round(result) === 0 ? 'on budget' : `${fmtDollars(result)} ${result < 0 ? 'over' : 'under'}`
}

export function MonthNotices({
  month,
  empty,
  onCopy,
  lastClose,
  onOpenLast,
  waiting,
  briefingHref,
}: {
  month: MonthSel
  empty: boolean
  onCopy?: () => void
  lastClose: Closing | null
  onOpenLast: () => void
  waiting: Waiting | null
  briefingHref: string
}) {
  const last = monthName(addMonths(month, -1))
  return (
    <>
      {empty && (
        <Row gap={2} wrap justify="between" sx={{ px: 2.5, py: 1.5, ...line }}>
          <Typography variant="body">Nothing planned for {monthName(month)} yet</Typography>
          {onCopy && (
            <Button variant="contained" size="small" onClick={onCopy}>
              Copy {last}’s amounts
            </Button>
          )}
        </Row>
      )}
      {lastClose && (lastClose.waiting.count > 0 || lastClose.moves.length > 0) && (
        <Box component="button" type="button" onClick={onOpenLast} sx={noticeRow}>
          <Mark />
          {last} ended {overUnder(lastClose.result)},{' '}
          {lastClose.waiting.count > 0 ? `${plural(lastClose.waiting.count, 'charge')} to review` : `${fmtDollars(lastClose.toMove)} to move`}
          <ChevronRightIcon sx={{ fontSize: icon.md, ml: 'auto' }} />
        </Box>
      )}
      {waiting && waiting.count > 0 && (
        <Box component={Link} href={briefingHref} sx={noticeRow}>
          <Mark />
          {plural(waiting.count, 'charge')} not counted yet, {fmtDollars(waiting.total)}
          <ChevronRightIcon sx={{ fontSize: icon.md, ml: 'auto' }} />
        </Box>
      )}
    </>
  )
}
