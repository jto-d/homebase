'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import { AppDialog, Stack } from '@/components/ui'
import { plural } from '@/lib/format'
import { space } from '@/lib/tokens'
import type { Charge } from './digest'

export function NoteDialog({
  charges,
  onClose,
  onSubmit,
}: {
  charges: Charge[]
  onClose: () => void
  onSubmit: (note: string) => void
}) {
  const saved = charges[0]!.note ?? ''
  const [note, setNote] = useState(saved)

  return (
    <AppDialog
      open
      onClose={onClose}
      title="Tell your agent"
      subtitle={charges.length === 1 ? charges[0]!.merchant : plural(charges.length, `${charges[0]!.merchant} charge`)}
      width={420}
    >
      <Stack
        component="form"
        gap={2}
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault()
          onSubmit(note)
          onClose()
        }}
        sx={{ px: space.dialogInset, pt: 0.5, pb: space.dialogInset }}
      >
        <TextField
          label="Note"
          size="small"
          autoFocus
          value={note}
          onChange={(e) => setNote(e.target.value)}
          helperText="Your agent reads this on its next run and suggests again."
          slotProps={{ htmlInput: { maxLength: 500 } }}
        />
        <Button type="submit" variant="contained" disabled={note.trim() === saved} sx={{ alignSelf: 'flex-start' }}>
          Save note
        </Button>
      </Stack>
    </AppDialog>
  )
}
