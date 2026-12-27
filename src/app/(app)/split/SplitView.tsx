'use client'

import { useOptimistic, useState, useTransition } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MuiLink from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import Link from 'next/link'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import { MonthStepper } from '@/components/MonthStepper'
import { MemberAvatar } from '@/components/MemberAvatar'
import { Band, EmptyState, ExitList, ListRow, Row, Stack } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import type { MonthSel } from '@/lib/date'
import { fmtDay, fmtMoney, monthLabel } from '@/lib/format'
import { firstName } from '@/lib/members'
import { clearError, showDone, showError } from '@/lib/notify'
import { listInset, tabularNums } from '@/lib/sx'
import { useHeld } from '@/lib/useHeld'
import type { SplitMonth } from '@/server/split'
import { useHousehold } from '../HouseholdContext'
import { LoadingArea } from '../LoadingArea'
import { PageHeader } from '../PageHeader'
import { useUrlState } from '../useUrlState'
import { createSettlement, deleteSettlement } from './actions'
import { SettleUpDialog } from './SettleUpDialog'

export function SplitView({ month, data }: { month: MonthSel; data: SplitMonth }) {
  const { me, partner, members, budgetStart } = useHousehold()
  const { shown, go, loading } = useUrlState(month)
  const [, startTransition] = useTransition()
  const [gone, hide] = useOptimistic<string[], string>([], (prev, id) => [...prev, id])
  const [settleOpen, setSettleOpen] = useState(false)
  const [settling, doneSettling] = useHeld(settleOpen || null)

  function remove({ id, ...settlement }: SplitMonth['settlements'][number]) {
    startTransition(async () => {
      hide(id)
      const { error } = await attempt(deleteSettlement({ id }))
      if (error) return showError(error)
      clearError()
      showDone('Deleted the payment.', () => restore(settlement))
    })
  }

  async function restore(settlement: Parameters<typeof createSettlement>[0]) {
    const { error } = await attempt(createSettlement(settlement))
    if (error) showError(error)
    else clearError()
  }

  if (partner == null) {
    return (
      <Stack>
        <PageHeader heading={<Typography variant="pageTitle">Split</Typography>} />
        <EmptyState>
          Pair up with someone to track who owes what.{' '}
          <MuiLink component={Link} href="/settings">
            Invite a partner
          </MuiLink>
          .
        </EmptyState>
      </Stack>
    )
  }

  const { outstanding, items } = data
  const settlements = data.settlements.filter((s) => !gone.includes(s.id))
  const square = outstanding.amount === 0

  const debtor = members.find((m) => m.id === outstanding.debtorUserId) ?? me
  const creditor = members.find((m) => m.id === outstanding.creditorUserId) ?? partner

  const labelFor = (userId: string) => (userId === me.id ? 'you' : firstName(partner))

  return (
    <Stack sx={{ flex: 1 }}>
      <PageHeader heading={<MonthStepper title="Split" value={shown} onChange={go} min={budgetStart} />} />

      <LoadingArea loading={loading}>
        <Row justify="between" align="center" gap={2} sx={{ ...listInset, py: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Row gap={1.5} align="center">
            {!square && <MemberAvatar member={debtor} size={40} />}
            <Typography variant="title">
              {square
                ? 'You’re settled up'
                : `${debtor.id === me.id ? 'You' : firstName(debtor)} ${debtor.id === me.id ? 'owe' : 'owes'} ${creditor.id === me.id ? 'you' : firstName(creditor)} ${fmtMoney(outstanding.amount)}`}
            </Typography>
          </Row>
          {!square && (
            <Button variant="contained" onClick={() => setSettleOpen(true)} sx={{ flex: 'none' }}>
              Settle up
            </Button>
          )}
        </Row>

        <Band title="Shared charges" />
        {items.length === 0 ? (
          <Typography variant="paragraph" sx={{ color: 'text.secondary', ...listInset, py: 2.5 }}>
            No shared charges in {monthLabel(month.year, month.month)}.
          </Typography>
        ) : (
          items.map((item) => (
            <ListRow key={item.transactionId}>
              <Stack sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="bodyStrong" noWrap>
                  {item.merchant}
                </Typography>
                <Typography variant="label" noWrap sx={{ color: 'text.secondary' }}>
                  {fmtDay(item.date)} · Paid by {labelFor(item.payerUserId)}
                  {item.owed !== item.amount && ` · ${fmtMoney(item.amount)} total`}
                </Typography>
              </Stack>
              <Typography variant="bodyStrong" sx={{ width: 96, textAlign: 'right', ...tabularNums }}>
                {fmtMoney(item.owed)}
              </Typography>
            </ListRow>
          ))
        )}

        <ExitList key={`${month.year}-${month.month}`} grow>
          {settlements.length > 0 && (
            <Box key="settlements">
              <Band title="Payments" />
              <ExitList grow>
                {settlements.map((s) => (
                  <ListRow key={s.id}>
                    <Stack sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="bodyStrong" noWrap>
                        {s.fromUserId === me.id ? 'You' : firstName(partner)} paid{' '}
                        {labelFor(s.toUserId)}
                      </Typography>
                      <Typography variant="label" noWrap sx={{ color: 'text.secondary' }}>
                        {fmtDay(s.date)}
                        {s.note ? ` · ${s.note}` : ''}
                      </Typography>
                    </Stack>
                    <IconButton
                      size="small"
                      aria-label={`Delete the ${fmtMoney(s.amount)} payment`}
                      onClick={(e) => e.detail < 2 && remove(s)}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                    <Typography variant="bodyStrong" sx={{ width: 96, textAlign: 'right', ...tabularNums }}>
                      {fmtMoney(s.amount)}
                    </Typography>
                  </ListRow>
                ))}
              </ExitList>
            </Box>
          )}
        </ExitList>
      </LoadingArea>

      {settling && (
        <SettleUpDialog
          open={settleOpen}
          onExited={doneSettling}
          onClose={() => setSettleOpen(false)}
          debtor={debtor}
          creditor={creditor}
          amountOwed={outstanding.amount}
          onSubmit={async (input) => (await attempt(createSettlement(input))).error ?? null}
        />
      )}
    </Stack>
  )
}
