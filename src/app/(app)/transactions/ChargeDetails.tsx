'use client'

import { useState } from 'react'
import Link from 'next/link'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MuiLink from '@mui/material/Link'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import CloseIcon from '@mui/icons-material/Close'
import { EditableMoney, Row, Segmented, Stack } from '@/components/ui'
import { roundCents, shareCents, toCents } from '@/lib/budget'
import { fmtLongDay, fmtMoney } from '@/lib/format'
import { firstName, memberLabel } from '@/lib/members'
import { inputText, tabularNums } from '@/lib/sx'
import { icon } from '@/lib/tokens'
import { useHeld } from '@/lib/useHeld'
import type { Charge } from '@/server/transactions'
import { useHousehold } from '../HouseholdContext'
import { CategoryItem } from './CategoryItem'
import { PayerAvatar } from './PayerAvatar'
import { RefundDialog } from './RefundDialog'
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
  onCustomSplit,
  onNote,
  onExpectRefund,
  onRefundDone,
  onRemoveRefund,
  onDelete,
  onClose,
}: {
  charge: Charge
  categories: string[]
  onAmount: (amount: number) => void
  onCategory: (path: string) => void
  onSplit: (partnerAmount: number) => void
  onCustomSplit: (partnerAmount: number) => Promise<string | null>
  onNote: (note: string) => void
  onExpectRefund: (amount: number) => Promise<string | null>
  onRefundDone: (arrived: boolean) => void
  onRemoveRefund: () => void
  onDelete: () => void
  onClose: () => void
}) {
  const { me, partner } = useHousehold()
  const { merchant, amount, originalAmount, partnerAmount, category, refund, refundReceived, refundSince } = charge
  const [note, setNote] = useState(charge.note ?? '')
  const [splitOpen, setSplitOpen] = useState(false)
  const [splitting, doneSplitting] = useHeld(splitOpen || null)

  const [refundOpen, setRefundOpen] = useState(false)
  const [refunding, doneRefunding] = useHeld(refundOpen || null)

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
            {originalAmount != null && refund === 0 && (
              <Button variant="subtle" size="small" onClick={() => onAmount(originalAmount)}>
                Revert to {fmtMoney(originalAmount)}
              </Button>
            )}
            {refund > 0 ? (
              <Typography variant="bodyStrong" sx={{ px: 1, ...tabularNums }}>
                {fmtMoney(roundCents(amount + refund))}
              </Typography>
            ) : (
              <EditableMoney label={`Amount for ${merchant}`} value={amount} onChange={onAmount} precise weight={600} />
            )}
          </Row>
        </Field>
        {refund > 0 && (
          <>
            <Field label={refundSince ? 'Refund expected' : 'Refunded'}>
              <Typography variant="bodyStrong" sx={tabularNums}>
                {fmtMoney(-refund)}
              </Typography>
            </Field>
            {refundSince && refundReceived > 0 && (
              <Field label="Arrived so far">
                <Typography variant="body" sx={tabularNums}>
                  {fmtMoney(refundReceived)}
                </Typography>
              </Field>
            )}
            <Field label="Counts as">
              <Typography variant="bodyStrong" sx={tabularNums}>
                {fmtMoney(amount)}
              </Typography>
            </Field>
            <Row gap={0.5} wrap sx={{ ml: -1.25 }}>
              {refundSince ? (
                <>
                  <Button variant="subtle" size="small" onClick={() => onRefundDone(true)}>
                    It arrived
                  </Button>
                  <Button variant="subtle" size="small" onClick={() => onRefundDone(false)}>
                    It isn’t coming
                  </Button>
                </>
              ) : (
                <Button variant="subtle" size="small" onClick={onRemoveRefund}>
                  Remove refund
                </Button>
              )}
            </Row>
          </>
        )}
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

      {amount === 0 ? null : charge.filed && category ? (
        <>
          <TextField
            select
            fullWidth
            size="small"
            label="Category"
            value={category}
            onChange={(e) => onCategory(e.target.value)}
            slotProps={{ select: { renderValue: () => category } }}
            sx={inputText}
          >
            {!categories.includes(category) && (
              <CategoryItem path={category} value={category} disabled />
            )}
            {categories.map((path) => (
              <CategoryItem key={path} path={path} value={path} />
            ))}
          </TextField>
          {other && (
            <Stack align="start" gap={0.5}>
              <Segmented
                value={split}
                onChange={(next) => (next === 'custom' ? setSplitOpen(true) : onSplit(next === 'half' ? half : 0))}
                options={[
                  { value: 'none', label: 'Not split' },
                  { value: 'half', label: '50/50' },
                  { value: 'custom', label: 'Custom' },
                ]}
              />
              <Typography variant="label" sx={{ color: 'text.secondary', ...tabularNums }}>
                {other.id === me.id ? 'Your' : `${firstName(other)}’s`} share: {fmtMoney(partnerAmount ?? 0)}
              </Typography>
            </Stack>
          )}
        </>
      ) : (
        <Alert severity="warning" icon={false}>
          This doesn’t count until it’s approved.{' '}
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
      <Row justify="between" wrap>
        <Button color="error" size="small" onClick={onDelete} sx={{ ml: -0.75 }}>
          Delete charge
        </Button>
        {!refundSince && amount > 0 && (
          <Button variant="subtle" size="small" onClick={() => setRefundOpen(true)} sx={{ mr: -1.25 }}>
            Expecting a refund
          </Button>
        )}
      </Row>

      {refunding && (
        <RefundDialog
          open={refundOpen}
          onExited={doneRefunding}
          charge={charge}
          onClose={() => setRefundOpen(false)}
          onSubmit={onExpectRefund}
        />
      )}

      {splitting && other && (
        <SplitShareDialog
          open={splitOpen}
          onExited={doneSplitting}
          merchant={merchant}
          amount={amount}
          payer={payer}
          counterparty={other}
          initialCounterpartyAmount={partnerAmount || null}
          unsplitLabel="Not split"
          onClose={() => setSplitOpen(false)}
          onSubmit={onCustomSplit}
        />
      )}
    </Stack>
  )
}
