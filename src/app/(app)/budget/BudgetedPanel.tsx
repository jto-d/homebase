'use client'

import Typography from '@mui/material/Typography'
import { ListRow, PanelHeader, Row, SurfaceCard } from '@/components/ui'
import type { BudgetTotals } from '@/lib/budget'
import { fmtDollars, fmtSigned } from '@/lib/format'
import { tabularNums } from '@/lib/sx'

/** Read-only breakdown of the month's budget total — editing happens in the ledger below. */
export function BudgetedPanel({ totals }: { totals: BudgetTotals }) {
  const { income, budgeted, savings, surplus } = totals
  const spending = budgeted - savings

  return (
    <SurfaceCard>
      <PanelHeader
        icon="wallet"
        title="Budgeted"
        subtitle={`${income > 0 ? Math.round((budgeted / income) * 100) : 0}% of income`}
      />

      <ListRow gap={1.25}>
        <Typography variant="body" sx={{ flex: 1 }}>
          Savings
        </Typography>
        <Typography variant="bodyStrong" sx={tabularNums}>{fmtDollars(savings)}</Typography>
      </ListRow>
      <ListRow last gap={1.25}>
        <Typography variant="body" sx={{ flex: 1 }}>
          Spending
        </Typography>
        <Typography variant="bodyStrong" sx={tabularNums}>{fmtDollars(spending)}</Typography>
      </ListRow>

      <Row
        align="baseline"
        justify="between"
        sx={{
          px: 2.5,
          py: 1.75,
          borderTop: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.sunken',
        }}
      >
        <Typography variant="label" sx={{ fontWeight: 600, color: 'text.secondary' }}>
          Unbudgeted income
        </Typography>
        <Typography variant="title" sx={{ color: surplus < 0 ? 'error.main' : 'text.primary', ...tabularNums }}>
          {fmtSigned(surplus)}
        </Typography>
      </Row>
    </SurfaceCard>
  )
}
