'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { AppDialog, Row } from '@/components/ui'
import { parseMoney } from '@/lib/budget'
import { today } from '@/lib/date'
import { typedMoney } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { inputText } from '@/lib/sx'
import { space } from '@/lib/tokens'
import { useSubmit } from '@/lib/useSubmit'
import type { Member } from '@/components/MemberAvatar'
import { MAX_AMOUNT, TOO_LARGE } from '../transactions/amount'

interface SettleUpDialogProps {
  open: boolean
  onClose: () => void
  onExited: () => void
  debtor: Member
  creditor: Member
  amountOwed: number
  onSubmit: (input: {
    fromUserId: string
    toUserId: string
    amount: number
    date: string
    note: string | null
  }) => Promise<string | null>
}

export function SettleUpDialog({ open, onClose, onExited, debtor, creditor, amountOwed, onSubmit }: SettleUpDialogProps) {
  const [fromUserId, setFromUserId] = useState(debtor.id)
  const [amount, setAmount] = useState(typedMoney(amountOwed))
  const [date, setDate] = useState(() => today())
  const [note, setNote] = useState('')
  const { saving, error, setError, submit } = useSubmit(onClose)

  const toUserId = fromUserId === debtor.id ? creditor.id : debtor.id

  function handleSubmit() {
    const value = parseMoney(amount)
    if (!value || value > MAX_AMOUNT) {
      setError(value ? TOO_LARGE : 'Enter an amount more than $0')
      return
    }
    submit(() => onSubmit({ fromUserId, toUserId, amount: value, date, note: note.trim() || null }))
  }

  return (
    <AppDialog open={open} onClose={() => !saving && onClose()} onExited={onExited} title="Settle up" width={420}>
      <Stack
        spacing={2}
        component="form"
        onChange={() => setError(null)}
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault()
          handleSubmit()
        }}
        sx={{ px: space.dialogInset, pt: 0.5, pb: space.dialogInset }}
      >
        <TextField label="Paid by" size="small" select value={fromUserId} onChange={(e) => setFromUserId(e.target.value)} sx={inputText}>
          <MenuItem value={debtor.id}>{memberLabel(debtor)}</MenuItem>
          <MenuItem value={creditor.id}>{memberLabel(creditor)}</MenuItem>
        </TextField>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 2, sm: 1.5 }}>
          <TextField
            label="Amount"
            size="small"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            sx={{ ...inputText, flex: { sm: 1 } }}
          />
          <TextField
            label="Date"
            type="date"
            size="small"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ ...inputText, flex: { sm: 1 } }}
          />
        </Stack>
        <TextField
          label="Note"
          size="small"
          placeholder="Venmo, cash, …"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          sx={inputText}
        />
        {error && (
          <Typography variant="body" role="alert" sx={{ color: 'error.main' }}>
            {error}
          </Typography>
        )}
        <Row justify="end" gap={1}>
          <Button variant="subtle" size="small" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" size="small" loading={saving}>
            Record payment
          </Button>
        </Row>
      </Stack>
    </AppDialog>
  )
}
