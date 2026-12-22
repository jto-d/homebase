'use client'

import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Link from 'next/link'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import HandshakeIcon from '@mui/icons-material/HandshakeOutlined'
import { MonthStepper, type MonthSel } from '@/components/MonthStepper'
import { MemberAvatar } from '@/components/MemberAvatar'
import { Eyebrow, ListRow, Row, Stack, SurfaceCard } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { fmtDay, fmtMoney } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { tabularNums } from '@/lib/sx'
import { brand } from '@/lib/theme'
import type { ActionResult } from '@/server/action'
import type { SplitMonth } from '@/server/split'
import { useHousehold } from '../HouseholdContext'
import { LoadingArea } from '../LoadingArea'
import { useUrlState } from '../useUrlState'
import { createSettlement, deleteSettlement } from './actions'
import { SettleUpDialog } from './SettleUpDialog'

export function SplitView({ month, data }: { month: MonthSel; data: SplitMonth }) {
  const { me, partner, members, budgetStart } = useHousehold()
  const { shown, go, loading } = useUrlState(month)
  const [error, setError] = useState<string | null>(null)
  const [settleOpen, setSettleOpen] = useState(false)

  /** Send a write and show its message if it fails. Resolves to whether it worked. */
  async function send(sent: Promise<ActionResult<unknown>>): Promise<boolean> {
    const { error } = await attempt(sent)
    setError(error ?? null)
    return error == null
  }

  if (partner == null) {
    return (
      <Stack gap={2} sx={{ maxWidth: 640, mx: 'auto', py: 8, textAlign: 'center' }} align="center">
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Split
        </Typography>
        <Typography sx={{ color: 'text.secondary' }}>
          Pair up with someone to track who owes who.{' '}
          <Link href="/settings" style={{ color: brand.teal[700] }}>
            Invite a partner
          </Link>
          .
        </Typography>
      </Stack>
    )
  }

  const { outstanding, items, settlements } = data
  const square = outstanding.amount === 0

  const debtor = members.find((m) => m.id === outstanding.debtorUserId) ?? me
  const creditor = members.find((m) => m.id === outstanding.creditorUserId) ?? partner

  function labelFor(userId: string): string {
    return userId === me.id ? 'you' : memberLabel(partner!)
  }

  return (
    <Stack gap={3} sx={{ maxWidth: 720, mx: 'auto' }}>
      <Stack direction="row" align="center" justify="between">
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Split
        </Typography>
        <MonthStepper value={shown} onChange={go} min={budgetStart} />
      </Stack>

      {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}

      <LoadingArea loading={loading}>
        <SurfaceCard>
          <Row justify="between" align="center" gap={2} sx={{ p: 3 }}>
            <Row gap={1.5} align="center">
              <MemberAvatar member={square ? me : debtor} size={40} />
              <Stack gap={0.25}>
                <Eyebrow>Balance</Eyebrow>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {square
                    ? "You're square"
                    : `${debtor.id === me.id ? 'You' : memberLabel(debtor)} ${debtor.id === me.id ? 'owe' : 'owes'} ${creditor.id === me.id ? 'you' : memberLabel(creditor)} ${fmtMoney(outstanding.amount)}`}
                </Typography>
              </Stack>
            </Row>
            {!square && (
              <Button variant="contained" startIcon={<HandshakeIcon />} onClick={() => setSettleOpen(true)}>
                Settle up
              </Button>
            )}
          </Row>
        </SurfaceCard>

        <SurfaceCard>
          <Box sx={{ px: 2.5, pt: 2, pb: 0.5 }}>
            <Eyebrow>This month&rsquo;s shared costs</Eyebrow>
          </Box>
          {items.length === 0 ? (
            <Typography variant="body2" sx={{ color: 'text.secondary', p: 3, pt: 1 }}>
              Nothing shared this month.
            </Typography>
          ) : (
            items.map((item, i) => (
              <ListRow key={item.transactionId} last={i === items.length - 1 && settlements.length === 0}>
                <Stack sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                    {item.merchant}
                  </Typography>
                  <Typography variant="caption" noWrap sx={{ color: 'text.secondary' }}>
                    {fmtDay(item.date)} · Paid by {labelFor(item.payerUserId)}
                    {item.owed !== item.amount && ` · of ${fmtMoney(item.amount)}`}
                  </Typography>
                </Stack>
                <Typography variant="body2" sx={{ width: 96, textAlign: 'right', fontWeight: 600, ...tabularNums }}>
                  {fmtMoney(item.owed)}
                </Typography>
              </ListRow>
            ))
          )}

          {settlements.length > 0 && (
            <>
              <Box sx={{ px: 2.5, pt: 2, pb: 0.5 }}>
                <Eyebrow>Settlements</Eyebrow>
              </Box>
              {settlements.map((s, i) => (
                <ListRow key={s.id} last={i === settlements.length - 1}>
                  <Stack sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                      {s.fromUserId === me.id ? 'You' : memberLabel(partner)} paid{' '}
                      {s.toUserId === me.id ? 'you' : memberLabel(partner)}
                    </Typography>
                    <Typography variant="caption" noWrap sx={{ color: 'text.secondary' }}>
                      {fmtDay(s.date)}
                      {s.note ? ` · ${s.note}` : ''}
                    </Typography>
                  </Stack>
                  <Typography variant="body2" sx={{ width: 96, textAlign: 'right', fontWeight: 600, ...tabularNums }}>
                    {fmtMoney(s.amount)}
                  </Typography>
                  <IconButton
                    size="small"
                    aria-label="Delete settlement"
                    onClick={() => send(deleteSettlement({ id: s.id }))}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </ListRow>
              ))}
            </>
          )}
        </SurfaceCard>
      </LoadingArea>

      <SettleUpDialog
        open={settleOpen}
        onClose={() => setSettleOpen(false)}
        debtor={debtor}
        creditor={creditor}
        amountOwed={outstanding.amount}
        onSubmit={(input) => send(createSettlement(input))}
      />
    </Stack>
  )
}
