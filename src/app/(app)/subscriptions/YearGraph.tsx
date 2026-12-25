import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { Dot, Row } from '@/components/ui'
import { addMonths, currentMonth, monthOrdinal, type MonthSel } from '@/lib/date'
import { fmtDollars, monthLabel, monthName } from '@/lib/format'
import { isDueIn, monthTotal, type TrackedSubscription } from '@/lib/subscriptions'
import { HOVER, tabularNums } from '@/lib/sx'
import { motion, radius } from '@/lib/tokens'
import { focusRing } from '../navItems'

const BAR_HEIGHT = 76

export function YearGraphKey() {
  return (
    <Row gap={2} sx={{ typography: 'label', color: 'text.secondary' }}>
      <Row gap={0.75}>
        <Dot size={8} color="text.disabled" />
        Monthly
      </Row>
      <Row gap={0.75}>
        <Dot size={8} color="chart.spent" />
        Yearly
      </Row>
    </Row>
  )
}

export function YearGraph({
  subs,
  view,
  month: picked,
  onPick,
}: {
  subs: TrackedSubscription[]
  view: string
  month: MonthSel | null
  onPick: (month: MonthSel | null) => void
}) {
  const yearlySubs = subs.filter((s) => s.yearly)
  const months = Array.from({ length: 12 }, (_, i) => {
    const month = addMonths(currentMonth(), i)
    return {
      month,
      total: monthTotal(subs, view, month),
      yearly: monthTotal(yearlySubs, view, month),
      names: yearlySubs.filter((s) => isDueIn(s, month)).map((s) => s.name),
    }
  })
  const most = Math.max(...months.map((m) => m.total), 1)

  return (
    <Box
      component="fieldset"
      aria-label="The next 12 months"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(6, minmax(0, 1fr))', sm: 'repeat(12, minmax(0, 1fr))' },
        columnGap: 0.5,
        rowGap: 1,
        minWidth: 0,
        m: 0,
        p: 0,
        border: 0,
      }}
    >
      {months.map(({ month, total, yearly, names }) => {
        const on = picked != null && monthOrdinal(picked) === monthOrdinal(month)
        const yearlyHeight = yearly > 0 ? Math.max(3, Math.round((yearly / most) * BAR_HEIGHT)) : 0
        const monthlyHeight = Math.max(2, Math.round(((total - yearly) / most) * BAR_HEIGHT))
        const strong = on || yearly > 0
        return (
          <Box
            key={monthOrdinal(month)}
            component="button"
            type="button"
            aria-pressed={on}
            aria-label={`${monthLabel(month.year, month.month)}, ${fmtDollars(total)}${names.length > 0 ? `, with ${names.join(' and ')}` : ''}`}
            title={names.length > 0 ? `Yearly: ${names.join(', ')}` : undefined}
            onClick={() => onPick(on ? null : month)}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              gap: 0.5,
              minWidth: 0,
              height: BAR_HEIGHT + 48,
              px: 0.5,
              py: 0.5,
              border: 0,
              borderRadius: radius.inner,
              bgcolor: on ? 'background.control' : 'transparent',
              fontFamily: 'inherit',
              cursor: 'pointer',
              touchAction: 'manipulation',
              transition: `background-color ${motion.fast}`,
              [HOVER]: { '&:hover': { bgcolor: on ? 'background.control' : 'hover.row' } },
              ...tabularNums,
              ...focusRing,
            }}
          >
            <Typography
              variant="note"
              component="span"
              sx={{ display: 'flex', justifyContent: 'center', width: '100%', whiteSpace: 'nowrap', color: strong ? 'text.primary' : 'text.secondary' }}
            >
              {fmtDollars(total)}
            </Typography>
            <Box
              sx={{
                width: '100%',
                overflow: 'hidden',
                opacity: picked && !on ? 0.55 : 1,
                borderTopLeftRadius: radius.inner,
                borderTopRightRadius: radius.inner,
              }}
            >
              {yearlyHeight > 0 && <Box sx={{ height: `${yearlyHeight}px`, bgcolor: 'chart.spent' }} />}
              <Box
                sx={{
                  height: `${monthlyHeight}px`,
                  bgcolor: 'text.disabled',
                  borderTop: yearlyHeight > 0 ? '2px solid' : 0,
                  borderColor: 'background.paper',
                }}
              />
            </Box>
            <Typography variant="note" component="span" sx={{ width: '100%', textAlign: 'center', color: on ? 'text.primary' : 'text.secondary' }}>
              {monthName(month).slice(0, 3)}
            </Typography>
          </Box>
        )
      })}
    </Box>
  )
}
