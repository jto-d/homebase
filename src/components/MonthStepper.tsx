'use client'

import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { Row } from '@/components/ui'
import { addMonths, currentMonth, monthOrdinal, type MonthSel } from '@/lib/date'
import { monthLabel } from '@/lib/format'
import { HOVER, tabularNums } from '@/lib/sx'
import { icon, radius, shadow, space } from '@/lib/tokens'

export function MonthStepper({
  title,
  value,
  onChange,
  min,
  max,
}: {
  title?: string
  value: MonthSel
  onChange: (next: MonthSel) => void
  min?: MonthSel | null
  max?: MonthSel | null
}) {
  const here = monthOrdinal(value)
  const atStart = min != null && here <= monthOrdinal(min)
  const atEnd = here >= monthOrdinal(max ?? addMonths(currentMonth(), 12))

  const arrowSx = (disabled: boolean) => ({
    width: title ? { xs: 32, sm: 36 } : 32,
    height: title ? 40 : 32,
    borderRadius: radius.inner,
    color: disabled ? 'text.disabled' : 'text.secondary',
    '&:hover': { bgcolor: 'transparent' },
    [HOVER]: {
      '&:hover': {
        bgcolor: disabled ? 'transparent' : title ? 'hover.control' : 'background.paper',
        boxShadow: disabled || title ? 'none' : shadow.raised,
      },
    },
  })

  const month = monthLabel(value.year, value.month)
  const previous = (
    <IconButton
      size="small"
      aria-label="Previous month"
      disabled={atStart}
      onClick={() => onChange(addMonths(value, -1))}
      sx={arrowSx(atStart)}
    >
      <ChevronLeftIcon sx={{ fontSize: icon.lg }} />
    </IconButton>
  )
  const next = (
    <IconButton
      size="small"
      aria-label="Next month"
      disabled={atEnd}
      onClick={() => onChange(addMonths(value, 1))}
      sx={arrowSx(atEnd)}
    >
      <ChevronRightIcon sx={{ fontSize: icon.lg }} />
    </IconButton>
  )

  if (title) {
    return (
      <Row>
        <Typography variant="pageTitle" aria-label={`${title}, ${month}`} sx={{ minWidth: { sm: 196 }, mr: { xs: -1, sm: 0.5 } }}>
          {month}
        </Typography>
        {previous}
        {next}
      </Row>
    )
  }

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
      {previous}
      <Typography variant="bodyStrong" sx={{ minWidth: 130, textAlign: 'center', ...tabularNums }}>
        {month}
      </Typography>
      {next}
    </Row>
  )
}
