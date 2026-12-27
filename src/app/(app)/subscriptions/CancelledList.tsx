import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Collapse from '@mui/material/Collapse'
import Typography from '@mui/material/Typography'
import { Chevron, Eyebrow, ExitList, ListRow, Stack } from '@/components/ui'
import { fmtDollars, fmtMoney, fmtNearDay } from '@/lib/format'
import { shareOf, yearlyTotal, type TrackedSubscription } from '@/lib/subscriptions'
import { HOVER, listInset, tabularNums } from '@/lib/sx'
import { focusRing } from '../navItems'

export function CancelledList({
  subs,
  view,
  first,
  onAddBack,
}: {
  subs: TrackedSubscription[]
  view: string
  first: boolean
  onAddBack: (sub: TrackedSubscription) => void
}) {
  const [open, setOpen] = useState(false)
  if (subs.length === 0) return null

  return (
    <Box component="section" aria-label="Cancelled">
      <Box
        component="button"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
          width: '100%',
          minHeight: 44,
          ...listInset,
          py: 1,
          border: 0,
          borderTop: first ? 0 : '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.sunken',
          color: 'text.secondary',
          fontFamily: 'inherit',
          textAlign: 'start',
          cursor: 'pointer',
          [HOVER]: { '&:hover': { bgcolor: 'hover.control' } },
          '&:active': { bgcolor: 'hover.control' },
          ...tabularNums,
          ...focusRing,
        }}
      >
        <Chevron open={open} />
        <Eyebrow sx={{ flex: 1 }}>Cancelled, {subs.length}</Eyebrow>
        <Typography variant="body">Saves {fmtDollars(yearlyTotal(subs, view))} a year</Typography>
      </Box>
      <Collapse in={open}>
        <Box sx={{ borderTop: '1px solid', borderColor: 'divider' }}>
          <ExitList>
            {subs.map((s, i) => (
              <ListRow key={s.id} gap={1.5} last={i === subs.length - 1}>
                <Stack sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="bodyStrong" sx={{ overflowWrap: 'anywhere' }}>
                    {s.name}
                  </Typography>
                  <Typography variant="label" sx={{ color: 'text.secondary', ...tabularNums }}>
                    Cancelled {fmtNearDay(s.cancelledOn!)}
                    {s.price != null && `, was ${fmtMoney(shareOf(s, view))} a ${s.yearly ? 'year' : 'month'}`}
                  </Typography>
                </Stack>
                <Button variant="subtle" size="small" aria-label={`Add ${s.name} back`} onClick={() => onAddBack(s)} sx={{ mr: -1.25, flex: 'none' }}>
                  Add back
                </Button>
              </ListRow>
            ))}
          </ExitList>
        </Box>
      </Collapse>
    </Box>
  )
}
