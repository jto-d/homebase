'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import { AppDialog, Row, Stack } from '@/components/ui'
import { plural } from '@/lib/format'
import { inputText } from '@/lib/sx'
import { space } from '@/lib/tokens'
import { useSubmit } from '@/lib/useSubmit'
import type { Charge } from './digest'

export function NoteDialog({
  charges,
  open,
  onClose,
  onExited,
  onSubmit,
}: {
  charges: Charge[]
  open: boolean
  onExited: () => void
  onClose: () => void
  onSubmit: (note: string) => Promise<string | null>
}) {
  const saved = charges[0].note ?? ''
  const [note, setNote] = useState(saved)
  const { saving, error, submit } = useSubmit(onClose)
  const unchanged = note.trim() === saved

  function save() {
    if (!unchanged) submit(() => onSubmit(note))
  }

  return (
    <AppDialog
      open={open}
      onExited={onExited}
      onClose={() => !saving && onClose()}
      title="Tell your agent"
      subtitle={charges.length === 1 ? charges[0].merchant : plural(charges.length, `${charges[0].merchant} charge`)}
      width={420}
    >
      <Stack
        component="form"
        gap={2}
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault()
          save()
        }}
        sx={{ px: space.dialogInset, pt: 0.5, pb: space.dialogInset }}
      >
        <TextField
          label="Note"
          size="small"
          autoFocus
          multiline
          minRows={2}
          maxRows={8}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
            e.preventDefault()
            save()
          }}
          error={error != null}
          helperText={error ?? 'Your agent reads this on its next run and suggests again.'}
          slotProps={{ htmlInput: { maxLength: 500 } }}
          sx={inputText}
        />
        <Row justify="end" gap={1}>
          <Button variant="subtle" size="small" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" size="small" loading={saving} disabled={unchanged}>
            Save note
          </Button>
        </Row>
      </Stack>
    </AppDialog>
  )
}
