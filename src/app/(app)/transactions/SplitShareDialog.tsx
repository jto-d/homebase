'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import Slider from '@mui/material/Slider'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { AppDialog, Row, Stack } from '@/components/ui'
import { MemberAvatar } from '@/components/MemberAvatar'
import type { Member } from '@/components/MemberAvatar'
import { roundCents, shareCents, toCents } from '@/lib/budget'
import { fmtMoney } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { tabularNums } from '@/lib/sx'
import { space } from '@/lib/tokens'
import { useSubmit } from '@/lib/useSubmit'
import { useHousehold } from '../HouseholdContext'

interface SplitShareDialogProps {
  open: boolean
  onClose: () => void
  onExited: () => void
  merchant: string
  amount: number
  payer: Member
  counterparty: Member
  initialCounterpartyAmount: number | null
  onSubmit: (counterpartyAmount: number) => Promise<string | null>
  submitLabel?: string
  unsplitLabel: string
}

export function SplitShareDialog({
  open,
  onClose,
  onExited,
  merchant,
  amount,
  payer,
  counterparty,
  initialCounterpartyAmount,
  onSubmit,
  submitLabel = 'Save',
  unsplitLabel,
}: SplitShareDialogProps) {
  const { me } = useHousehold()
  const [pct, setPct] = useState(
    initialCounterpartyAmount == null ? 50 : (toCents(initialCounterpartyAmount) / toCents(amount)) * 100
  )
  const { saving, error, submit } = useSubmit(onClose)

  const counterpartyShare = shareCents(amount, pct) / 100
  const payerShare = roundCents(amount - counterpartyShare)
  const iPaid = payer.id === me.id
  const sides = [
    { member: payer, share: payerShare },
    { member: counterparty, share: counterpartyShare },
  ]
  if (!iPaid) sides.reverse()

  return (
    <AppDialog open={open} onClose={() => !saving && onClose()} onExited={onExited} title={`Split ${merchant}`} subtitle={fmtMoney(amount)} width={420}>
      <Stack gap={2.5} sx={{ px: space.dialogInset, pb: space.dialogInset }}>
        <Box sx={{ px: 0.75 }}>
          <Slider
            aria-label="Your share"
            value={iPaid ? 100 - Math.round(pct) : Math.round(pct)}
            onChange={(_e, v) => setPct(iPaid ? 100 - (v as number) : (v as number))}
            step={1}
            min={0}
            max={100}
            marks={[0, 25, 50, 75, 100].map((value) => ({ value }))}
            valueLabelDisplay="auto"
            valueLabelFormat={(v) => `${v}%`}
          />
        </Box>

        <Row justify="between" gap={2} sx={{ px: 0.25 }}>
          {sides.map(({ member, share }, i) => (
            <Row key={member.id} gap={1} sx={i === 0 ? { flex: 'none' } : { minWidth: 0, flexDirection: 'row-reverse', textAlign: 'end' }}>
              <MemberAvatar member={member} size={26} />
              <Stack align={i === 0 ? 'start' : 'end'} sx={{ minWidth: 0 }}>
                <Typography variant="label" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
                  {i === 0 ? 'You' : memberLabel(member)}
                </Typography>
                <Typography variant="bodyStrong" sx={tabularNums}>
                  {fmtMoney(share)}
                </Typography>
              </Stack>
            </Row>
          ))}
        </Row>

        {error && (
          <Typography variant="body" role="alert" sx={{ color: 'error.main' }}>
            {error}
          </Typography>
        )}

        <Row justify="between">
          <Button variant="subtle" size="small" disabled={saving} onClick={() => submit(() => onSubmit(0))}>
            {unsplitLabel}
          </Button>
          <Row gap={1}>
            <Button variant="subtle" size="small" disabled={saving} onClick={onClose}>
              Cancel
            </Button>
            <Button variant="contained" size="small" loading={saving} onClick={() => submit(() => onSubmit(counterpartyShare))}>
              {submitLabel}
            </Button>
          </Row>
        </Row>
      </Stack>
    </AppDialog>
  )
}
