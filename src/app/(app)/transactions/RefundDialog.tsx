'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import useMediaQuery from '@mui/material/useMediaQuery'
import { AppDialog, Row, Stack } from '@/components/ui'
import { parseMoney, roundCents, toCents } from '@/lib/budget'
import { fmtDay, fmtMoney, typedMoney } from '@/lib/format'
import { inputText } from '@/lib/sx'
import { space } from '@/lib/tokens'
import { useSubmit } from '@/lib/useSubmit'

export function RefundDialog({
  charge,
  open,
  onClose,
  onExited,
  onSubmit,
}: {
  charge: { merchant: string; date: string; amount: number }
  open: boolean
  onClose: () => void
  onExited: () => void
  onSubmit: (amount: number) => Promise<string | null>
}) {
  const [typed, setTyped] = useState(typedMoney(charge.amount))
  const { saving, error, submit } = useSubmit(onClose)
  const hasKeyboard = useMediaQuery('(pointer: fine)', { noSsr: true })
  const amount = parseMoney(typed) ?? 0
  const tooMuch = toCents(amount) > toCents(charge.amount)
  const kept = roundCents(charge.amount - amount)
  const help = tooMuch
    ? `The charge is only ${fmtMoney(charge.amount)}.`
    : kept > 0 && amount > 0
      ? `${fmtMoney(kept)} still counts. The rest stops counting now.`
      : 'The charge stops counting now, before the refund arrives.'

  return (
    <AppDialog
      open={open}
      onExited={onExited}
      onClose={() => !saving && onClose()}
      title="Expecting a refund"
      subtitle={`${charge.merchant}, ${fmtMoney(charge.amount)} on ${fmtDay(charge.date)}`}
      width={420}
    >
      <Stack
        component="form"
        gap={2}
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault()
          if (amount > 0 && !tooMuch) submit(() => onSubmit(amount))
        }}
        sx={{ px: space.dialogInset, pt: 0.5, pb: space.dialogInset }}
      >
        <TextField
          label="Refund amount"
          size="small"
          autoFocus={hasKeyboard}
          value={typed}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setTyped(e.target.value)}
          error={error != null || tooMuch}
          helperText={error ?? help}
          slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          sx={inputText}
        />
        <Row justify="end" gap={1}>
          <Button variant="subtle" size="small" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" size="small" loading={saving} disabled={amount <= 0 || tooMuch}>
            Wait for refund
          </Button>
        </Row>
      </Stack>
    </AppDialog>
  )
}
