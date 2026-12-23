'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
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
  onSubmit: (note: string) => Promise<string | null>
}) {
  const saved = charges[0]!.note ?? ''
  const [note, setNote] = useState(saved)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const unchanged = note.trim() === saved

  async function save() {
    if (saving || unchanged) return
    setSaving(true)
    const failed = await onSubmit(note)
    setSaving(false)
    setError(failed)
    if (!failed) onClose()
  }

  return (
    <AppDialog
      open
      onClose={() => !saving && onClose()}
      title="Tell your agent"
      subtitle={charges.length === 1 ? charges[0]!.merchant : plural(charges.length, `${charges[0]!.merchant} charge`)}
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
          helperText="Your agent reads this on its next run and suggests again."
          slotProps={{ htmlInput: { maxLength: 500 } }}
        />
        {error && (
          <Typography variant="body" role="alert" sx={{ color: 'error.main' }}>
            {error}
          </Typography>
        )}
        <Button type="submit" variant="contained" loading={saving} disabled={unchanged} sx={{ alignSelf: 'flex-start' }}>
          Save note
        </Button>
      </Stack>
    </AppDialog>
  )
}
