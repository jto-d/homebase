'use client'

import { useState } from 'react'
import Link from 'next/link'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MuiLink from '@mui/material/Link'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import CloseIcon from '@mui/icons-material/Close'
import { EditableMoney, Row, Segmented, Stack } from '@/components/ui'
import { shareCents, toCents } from '@/lib/budget'
import { fmtLongDay, fmtMoney } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { inputText, tabularNums } from '@/lib/sx'
import { icon } from '@/lib/tokens'
import type { Charge } from '@/server/transactions'
import { useHousehold } from '../HouseholdContext'
import { DeleteTransactionDialog } from './DeleteTransactionDialog'
import { PayerAvatar } from './PayerAvatar'
import { SplitShareDialog } from './SplitShareDialog'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Row justify="between" gap={2} sx={{ minHeight: 40 }}>
      <Typography variant="body" sx={{ flex: 'none', color: 'text.secondary' }}>
        {label}
      </Typography>
      {children}
    </Row>
  )
}

export function ChargeDetails({
  charge,
  categories,
  onAmount,
  onCategory,
  onSplit,
  onNote,
  onDelete,
  onClose,
}: {
  charge: Charge
  categories: string[]
  onAmount: (amount: number) => void
  onCategory: (path: string) => void
  onSplit: (partnerAmount: number) => Promise<boolean>
  onNote: (note: string) => void
  onDelete: () => void
  onClose: () => void
}) {
  const { me, partner } = useHousehold()
  const { merchant, amount, originalAmount, partnerAmount, category } = charge
  const [note, setNote] = useState(charge.note ?? '')
  const [dialog, setDialog] = useState<'split' | 'delete' | null>(null)

  const paidByPartner = partner != null && charge.ownerId === partner.id
  const payer = paidByPartner ? partner : me
  const other = paidByPartner ? me : partner
  const payerName = charge.ownerId == null && partner ? 'Joint account' : payer.id === me.id ? 'You' : memberLabel(payer)
  const half = shareCents(amount, 50) / 100
  const split = !partnerAmount ? 'none' : toCents(partnerAmount) === toCents(half) ? 'half' : 'custom'

  return (
    <Stack gap={1.5}>
      <Stack>
        <Row justify="between" align="start" gap={1} sx={{ mb: 1 }}>
          <Typography variant="title" component="h2" sx={{ overflowWrap: 'anywhere', textWrap: 'pretty' }}>
            {merchant}
          </Typography>
          <IconButton aria-label="Close details" onClick={onClose} sx={{ mt: -0.75, mr: -1 }}>
            <CloseIcon sx={{ fontSize: icon.lg }} />
          </IconButton>
        </Row>
        <Field label="Amount">
          <Row gap={0.5} sx={{ mr: -1 }}>
            {originalAmount != null && (
              <Button variant="subtle" size="small" onClick={() => onAmount(originalAmount)}>
                Revert to {fmtMoney(originalAmount)}
              </Button>
            )}
            <EditableMoney label={`Amount for ${merchant}`} value={amount} onChange={onAmount} precise weight={600} />
          </Row>
        </Field>
        <Field label="Date">
          <Typography variant="body">{fmtLongDay(charge.date)}</Typography>
        </Field>
        <Field label="Paid by">
          <Row gap={0.75}>
            <PayerAvatar ownerId={charge.ownerId ?? (partner ? null : me.id)} />
            <Typography variant="body">{payerName}</Typography>
          </Row>
        </Field>
        <Field label="Account">
          <Typography variant="body" sx={{ textAlign: 'end' }}>
            {charge.account ?? 'Added by hand'}
          </Typography>
        </Field>
      </Stack>

      {charge.filed && category ? (
        <>
          <TextField
            select
            fullWidth
            size="small"
            label="Category"
            value={category}
            onChange={(e) => onCategory(e.target.value)}
            sx={inputText}
          >
            {!categories.includes(category) && (
              <MenuItem value={category} disabled>
                {category}
              </MenuItem>
            )}
            {categories.map((path) => (
              <MenuItem key={path} value={path}>
                {path}
              </MenuItem>
            ))}
          </TextField>
          {other && (
            <Row justify="between" gap={1} wrap>
              <Segmented
                value={split}
                onChange={(next) => (next === 'custom' ? setDialog('split') : onSplit(next === 'half' ? half : 0))}
                options={[
                  { value: 'none', label: 'Not split' },
                  { value: 'half', label: '50/50' },
                  { value: 'custom', label: 'Custom' },
                ]}
              />
              {!!partnerAmount && (
                <Typography variant="label" sx={{ color: 'text.secondary', ...tabularNums }}>
                  {other.id === me.id ? 'You' : memberLabel(other).split(' ')[0]} {fmtMoney(partnerAmount)}
                </Typography>
              )}
            </Row>
          )}
        </>
      ) : (
        <Alert severity="warning" icon={false}>
          This isn’t in your budget until it’s approved.{' '}
          <MuiLink component={Link} href={paidByPartner ? `/briefing?ownerId=${partner.id}` : '/briefing'}>
            Review on Briefing
          </MuiLink>
        </Alert>
      )}

      <TextField
        fullWidth
        multiline
        maxRows={5}
        size="small"
        label="Note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => note.trim() !== (charge.note ?? '') && onNote(note.trim())}
        slotProps={{ htmlInput: { maxLength: 500 } }}
        sx={inputText}
      />
      <Button color="error" size="small" onClick={() => setDialog('delete')} sx={{ alignSelf: 'flex-start', ml: -0.75 }}>
        Delete charge
      </Button>

      {dialog === 'split' && other && (
        <SplitShareDialog
          merchant={merchant}
          amount={amount}
          payer={payer}
          counterparty={other}
          initialCounterpartyAmount={partnerAmount || null}
          unsplitLabel="Not split"
          onClose={() => setDialog(null)}
          onSubmit={onSplit}
          onUnsplit={() => onSplit(0)}
        />
      )}
      {dialog === 'delete' && (
        <DeleteTransactionDialog merchant={merchant} amount={amount} onClose={() => setDialog(null)} onConfirm={onDelete} />
      )}
    </Stack>
  )
}
