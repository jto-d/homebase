'use client'

import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { Dot, Row, Stat, SurfaceCard, VDivider } from '@/components/ui'
import type { MonthSel } from '@/lib/budget'
import { budgetPace, type BudgetTotals } from '@/lib/budget'
import { fmtDollars, fmtSigned } from '@/lib/format'
import { radius } from '@/lib/tokens'

const LEGEND = [
  { c: 'chart.spent', label: 'Spent' },
  { c: 'chart.remaining', label: 'Left to spend' },
]

/** The runway view: one hero number (what's left), spend pace against the days remaining. */
export function SummaryStrip({ totals, sel }: { totals: BudgetTotals; sel: MonthSel }) {
  const { budgeted, spent, spendingRemaining, surplus } = totals
  const { leftToSpend, daysLeft, perDay, overspent } = budgetPace(totals, sel)
  const unbudgeted = surplus // income minus budget — same number, different frame here

  const spentFrac = budgeted > 0 ? spent / budgeted : 0
  const leftFrac = budgeted > 0 ? Math.max(0, 1 - spentFrac) : 0

  const cellSx = { flex: 1, px: { xs: 2, sm: 2.5 } }

  return (
    <SurfaceCard>
      <Row align="stretch" sx={{ py: 2.5, px: 1 }}>
        <Box sx={{ ...cellSx, flex: 1.5 }}>
          <Stat
            label="Left to spend"
            value={fmtDollars(leftToSpend)}
            size="hero"
            color="primary.main"
            sub={
              <Row inline gap={1}>
                <span>{daysLeft} day{daysLeft !== 1 ? 's' : ''} to go</span>
                <Dot size={3} color="dividerStrong" />
                <span>{fmtDollars(perDay)} / day</span>
              </Row>
            }
          />
        </Box>
        <VDivider sx={{ my: 0.75 }} />
        <Box sx={cellSx}>
          <Stat
            label="Spending remaining"
            value={fmtSigned(spendingRemaining)}
            valueColor={spendingRemaining < 0 ? 'error.main' : undefined}
            sub="outside savings"
          />
        </Box>
        <VDivider sx={{ my: 0.75 }} />
        <Box sx={cellSx}>
          <Stat
            label="Overspent so far"
            value={fmtDollars(overspent)}
            valueColor={overspent > 0 ? 'warning.main' : undefined}
            sub="above an even pace"
          />
        </Box>
        <VDivider sx={{ my: 0.75 }} />
        <Box sx={cellSx}>
          <Stat
            label="Unbudgeted"
            value={fmtSigned(unbudgeted)}
            valueColor={unbudgeted < 0 ? 'error.main' : undefined}
            sub="income minus budget"
          />
        </Box>
      </Row>

      <Box sx={{ px: 3.5, pb: 2.5 }}>
        <Row align="stretch" sx={{ height: 8, borderRadius: radius.pill, overflow: 'hidden', bgcolor: 'background.control' }}>
          {spentFrac > 0 && <Box sx={{ width: `${Math.min(100, spentFrac * 100)}%`, bgcolor: 'chart.spent' }} />}
          {leftFrac > 0 && <Box sx={{ width: `${leftFrac * 100}%`, bgcolor: 'chart.remaining' }} />}
        </Row>
        <Row gap={2} wrap sx={{ mt: 1.25 }}>
          {LEGEND.map(({ c, label }) => (
            <Row key={label} inline gap={1}>
              <Dot size={9} color={c} />
              <Typography variant="label" sx={{ color: 'text.secondary' }}>
                {label}
              </Typography>
            </Row>
          ))}
        </Row>
      </Box>
    </SurfaceCard>
  )
}
