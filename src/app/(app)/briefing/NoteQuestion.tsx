'use client'

import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { Row, Stack } from '@/components/ui'
import { fmtDay, fmtMoney } from '@/lib/format'
import { focusOutline, tabularNums } from '@/lib/sx'
import type { WaitingNote } from '@/server/notes'
import type { Charge } from './digest'

export function NoteQuestion({
  note,
  charges,
  onPick,
  onNone,
}: {
  note: WaitingNote
  charges: Pick<Charge, 'id' | 'merchant' | 'date' | 'amount'>[]
  onPick: (chargeId: string) => void
  onNone: () => void
}) {
  return (
    <Stack
      component="article"
      tabIndex={-1}
      gap={1}
      sx={{ py: 2.5, borderTop: '1px solid', borderColor: 'divider', ...focusOutline }}
    >
      <Typography variant="panelTitle" component="h3" sx={{ overflowWrap: 'anywhere' }}>
        &ldquo;{note.text}&rdquo;
      </Typography>
      <Typography variant="body" sx={{ color: 'text.secondary' }}>
        Bought {fmtDay(note.date)}
      </Typography>
      <Row gap={1} wrap>
        {charges.map((c) => (
          <Button
            key={c.id}
            variant="outlined"
            size="small"
            onClick={(e) => e.detail < 2 && onPick(c.id)}
            sx={tabularNums}
          >
            {c.merchant}, {fmtDay(c.date)}, {fmtMoney(c.amount)}
          </Button>
        ))}
        <Button variant="subtle" size="small" onClick={(e) => e.detail < 2 && onNone()}>
          None of these
        </Button>
      </Row>
    </Stack>
  )
}
