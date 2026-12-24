'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { AppDialog, Row } from '@/components/ui'
import { today } from '@/lib/date'
import { memberLabel } from '@/lib/members'
import { inputText } from '@/lib/sx'
import { space } from '@/lib/tokens'
import { useSubmit } from '@/lib/useSubmit'
import type { Member } from '@/components/MemberAvatar'

const JOINT = '__joint__'

interface AddTransactionDialogProps {
  open: boolean
  onClose: () => void
  members: Member[]
  meId: string
  onSubmit: (input: { merchant: string; date: string; amount: number; ownerId: string | null }) => Promise<string | null>
}

export function AddTransactionDialog({ open, onClose, members, meId, onSubmit }: AddTransactionDialogProps) {
  const [merchant, setMerchant] = useState('')
  const [date, setDate] = useState(() => today())
  const [amount, setAmount] = useState('')
  const [payer, setPayer] = useState(meId)
  const { saving, error, setError, submit } = useSubmit(onClose)

  function reset() {
    setMerchant('')
    setAmount('')
    setError(null)
  }

  function handleSubmit() {
    const value = Number(amount)
    if (!merchant.trim() || !Number.isFinite(value) || value <= 0) {
      setError('Enter a merchant and an amount more than $0')
      return
    }
    submit(() => onSubmit({ merchant, date, amount: value, ownerId: payer === JOINT ? null : payer }))
  }

  return (
    <AppDialog open={open} onClose={onClose} onExited={reset} title="Add a charge" width={420}>
      <Stack
        spacing={2}
        component="form"
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault()
          handleSubmit()
        }}
        sx={{ px: space.dialogInset, pt: 0.5, pb: space.dialogInset }}
      >
        <TextField
          label="Merchant"
          size="small"
          autoFocus
          value={merchant}
          onChange={(e) => setMerchant(e.target.value)}
          sx={inputText}
        />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 2, sm: 1.5 }}>
          <TextField
            label="Date"
            type="date"
            size="small"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ ...inputText, flex: { sm: 1 } }}
          />
          <TextField
            label="Amount"
            size="small"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            sx={{ ...inputText, width: { sm: 120 } }}
          />
        </Stack>
        <TextField label="Paid by" size="small" select value={payer} onChange={(e) => setPayer(e.target.value)} sx={inputText}>
          {members.map((m) => (
            <MenuItem key={m.id} value={m.id}>
              {memberLabel(m)}
            </MenuItem>
          ))}
          <MenuItem value={JOINT}>Joint account</MenuItem>
        </TextField>
        {error && (
          <Typography variant="body" role="alert" sx={{ color: 'error.main' }}>
            {error}
          </Typography>
        )}
        <Row justify="end" gap={1}>
          <Button variant="subtle" size="small" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" size="small" loading={saving}>
            Add charge
          </Button>
        </Row>
      </Stack>
    </AppDialog>
  )
}
