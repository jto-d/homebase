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
}: {
  title?: string
  value: MonthSel
  onChange: (next: MonthSel) => void
  min?: MonthSel | null
}) {
  const here = monthOrdinal(value)
  const atStart = min != null && here <= monthOrdinal(min)
  const atEnd = here >= monthOrdinal(addMonths(currentMonth(), 12))

  const arrowSx = (disabled: boolean) => ({
    width: title ? 28 : 24,
    height: title ? 28 : 24,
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
      <Row sx={{ minWidth: 0 }}>
        <Typography aria-hidden variant="pageTitle" component="span" sx={{ display: { xs: 'none', md: 'inline' }, fontWeight: 500, color: 'text.secondary' }}>
          {title}
        </Typography>
        <ChevronRightIcon aria-hidden sx={{ display: { xs: 'none', md: 'block' }, mx: 0.25, fontSize: icon.md, color: 'text.disabled' }} />
        <Typography variant="pageTitle" aria-label={`${title}, ${month}`} noWrap sx={{ minWidth: { md: 124 }, mr: 0.5 }}>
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
