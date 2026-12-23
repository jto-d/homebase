'use client'

import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { Row } from '@/components/ui'
import { addMonths, currentMonth, monthOrdinal, type MonthSel } from '@/lib/date'
import { monthLabel } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import { icon, radius, shadow, space } from '@/lib/tokens'

export function MonthStepper({
  value,
  onChange,
  min,
  max,
}: {
  value: MonthSel
  onChange: (next: MonthSel) => void
  min?: MonthSel | null
  max?: MonthSel | null
}) {
  const here = monthOrdinal(value)
  const atStart = min != null && here <= monthOrdinal(min)
  const atEnd = here >= monthOrdinal(max ?? addMonths(currentMonth(), 12))

  const arrowSx = (disabled: boolean) => ({
    width: 32,
    height: 32,
    borderRadius: radius.inner,
    color: disabled ? 'text.disabled' : 'text.secondary',
    '&:hover': {
      bgcolor: disabled ? 'transparent' : 'background.paper',
      boxShadow: disabled ? 'none' : shadow.raised,
    },
  })

  return (
    <Row
      inline
      gap={0.25}
      sx={{
        p: space.trackInset,
        bgcolor: 'background.control',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: radius.control,
      }}
    >
      <IconButton
        size="small"
        aria-label="Previous month"
        disabled={atStart}
        onClick={() => onChange(addMonths(value, -1))}
        sx={arrowSx(atStart)}
      >
        <ChevronLeftIcon sx={{ fontSize: icon.lg }} />
      </IconButton>
      <Typography variant="bodyStrong" sx={{ minWidth: 130, textAlign: 'center', ...tabularNums }}>
        {monthLabel(value.year, value.month)}
      </Typography>
      <IconButton
        size="small"
        aria-label="Next month"
        disabled={atEnd}
        onClick={() => onChange(addMonths(value, 1))}
        sx={arrowSx(atEnd)}
      >
        <ChevronRightIcon sx={{ fontSize: icon.lg }} />
      </IconButton>
    </Row>
  )
}
