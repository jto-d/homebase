'use client'

import { useOptimistic, useState, useTransition } from 'react'
import Link from 'next/link'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import MuiLink from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import AccountBalanceIcon from '@mui/icons-material/AccountBalanceOutlined'
import { LinkBankDialog } from '@/components/LinkBankDialog'
import { MonthStepper } from '@/components/MonthStepper'
import { Row, Stack, SurfaceCard } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { roundCents, sumMoney } from '@/lib/budget'
import type { MonthSel } from '@/lib/date'
import { dayHeading, fmtMoney, monthLabel, plural } from '@/lib/format'
import { clearError, showDone, showError } from '@/lib/notify'
import { tabularNums } from '@/lib/sx'
import { motion, radius, shadow } from '@/lib/tokens'
import { useHeld } from '@/lib/useHeld'
import type { ActionResult } from '@/server/action'
import type { RefundChange } from '@/server/refunds'
import type { Charge, Transactions } from '@/server/transactions'
import { BankStatus } from '../BankStatus'
import { DetailsSheet } from '../DetailsSheet'
import { useHousehold } from '../HouseholdContext'
import { LoadingArea } from '../LoadingArea'
import { PageHeader } from '../PageHeader'
import { PersonSwitch } from '../PersonSwitch'
import { useUrlState } from '../useUrlState'
import * as actions from './actions'
import { AddTransactionDialog } from './AddTransactionDialog'
import { ChargeDetails } from './ChargeDetails'
import { ChargeRow, rowId } from './ChargeRow'
import { DeleteTransactionDialog } from './DeleteTransactionDialog'
import { SearchField } from './SearchField'

type Edit = Partial<Charge> & { gone?: boolean }

const EVERYONE = 'everyone'
const NONE: Record<string, Edit> = {}

const focusRow = (id?: string) => id && document.getElementById(rowId(id))?.focus()

function byDay(charges: Charge[]) {
  const days = new Map<string, Charge[]>()
  for (const c of charges) days.set(c.date, [...(days.get(c.date) ?? []), c])
  return [...days]
}

export function TransactionsView({ list, data }: { list: MonthSel & { ownerId: string; q: string }; data: Transactions }) {
  const { me, partner, members, budgetStart } = useHousehold()
  const { shown, go, loading } = useUrlState(list)
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const [addOpen, setAddOpen] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Charge | null>(null)
  const [toDelete, doneDeleting] = useHeld(deleting)
  const [, startTransition] = useTransition()
  const [edits, showEdit] = useOptimistic(NONE, (prev, [id, edit]: [string, Edit]) => ({
    ...prev,
    [id]: { ...prev[id], ...edit },
  }))

  const query = list.q.trim()
  const charges = data.charges.filter((c) => !edits[c.id]?.gone).map((c) => ({ ...c, ...edits[c.id] }))
  const open = charges.find((c) => c.id === openId) ?? null
  const besideList = open != null && !isPhone
  const waiting = charges.filter((c) => !c.filed).length
  const unlistedTotal = data.total - sumMoney(data.charges, (c) => c.amount)
  const count = data.count - (data.charges.length - charges.length)

  async function send<T>(sent: Promise<ActionResult<T>>): Promise<ActionResult<T>> {
    const result = await attempt(sent)
    if (result.error) showError(result.error)
    else clearError()
    return result
  }

  function save(
    id: string,
    edit: Edit,
    sent: () => Promise<ActionResult<unknown>>,
    sendWith: typeof attempt = send
  ): Promise<string | null> {
    return new Promise((resolve) =>
      startTransition(async () => {
        showEdit([id, edit])
        resolve((await sendWith(sent())).error ?? null)
      })
    )
  }

  const saveSplit = ({ id }: Charge, partnerAmount: number, sendWith?: typeof attempt) =>
    save(id, { partnerAmount }, () => actions.setSplitAmount({ id, partnerAmount }), sendWith)

  function close() {
    focusRow(openId ?? undefined)
    setOpenId(null)
  }

  function setAmount({ id, amount, originalAmount, partnerAmount }: Charge, next: number) {
    const original = originalAmount ?? amount
    save(
      id,
      {
        amount: next,
        originalAmount: original === next ? null : original,
        partnerAmount: partnerAmount && roundCents((partnerAmount / amount) * next),
      },
      () => actions.updateAmount({ id, amount: next })
    )
  }

  function refundDone(message: string, change: RefundChange) {
    showDone(message, () => save(change.id, {}, () => actions.undoRefund(change)))
  }

  async function expectRefund({ id, merchant }: Charge, amount: number) {
    const result = await attempt(actions.expectRefund({ id, amount }))
    if (result.data) refundDone(`Waiting on ${fmtMoney(amount)} from ${merchant}.`, result.data)
    return result.error ?? null
  }

  async function finishRefund({ id, merchant }: Charge, arrived: boolean) {
    const { data: change } = await send(actions.finishRefund({ id, arrived }))
    if (change) refundDone(arrived ? `Marked the ${merchant} refund as arrived.` : `${merchant} counts again.`, change)
  }

  function remove({ id }: Charge) {
    const at = charges.findIndex((c) => c.id === id)
    const neighbor = (charges[at + 1] ?? charges[at - 1])?.id
    setOpenId(null)
    save(id, { gone: true }, () => actions.deleteTransaction({ id }))
    setTimeout(() => focusRow(neighbor))
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    if (e.defaultPrevented) return
    if (e.key === 'Escape' && open) return close()
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const at = charges.findIndex((c) => rowId(c.id) === document.activeElement?.id)
    const next = at < 0 ? undefined : charges[at + (e.key === 'ArrowDown' ? 1 : -1)]
    if (!next) return
    e.preventDefault()
    focusRow(next.id)
    if (open) setOpenId(next.id)
  }

  const details = open ? (
    <ChargeDetails
      key={open.id}
      charge={open}
      categories={data.categories}
      onAmount={(amount) => setAmount(open, amount)}
      onCategory={(path) => save(open.id, { category: path }, () => actions.setCategory({ id: open.id, path }))}
      onSplit={(partnerAmount) => saveSplit(open, partnerAmount)}
      onCustomSplit={(partnerAmount) => saveSplit(open, partnerAmount, attempt)}
      onNote={(note) => save(open.id, { note: note || null }, () => actions.setNote({ id: open.id, note }))}
      onExpectRefund={(amount) => expectRefund(open, amount)}
      onRefundDone={(arrived) => finishRefund(open, arrived)}
      onRemoveRefund={() => send(actions.removeRefund({ id: open.id }))}
      onDelete={() => setDeleting(open)}
      onClose={close}
    />
  ) : null

  return (
    <Stack gap={3}>
      <PageHeader
        heading={
          <MonthStepper title="Transactions" value={shown} onChange={(month) => go({ ...month, q: '' })} min={budgetStart} />
        }
        people={
          partner && (
            <PersonSwitch
              value={shown.ownerId || EVERYONE}
              onChange={(id) => go({ ownerId: id === EVERYONE ? '' : id })}
              everyone={EVERYONE}
            />
          )
        }
        menu={[{ label: data.hasLinkedBank ? 'Link another bank' : 'Link a bank', onClick: () => setLinkOpen(true) }]}
        add={{ label: 'Add charge', onClick: () => setAddOpen(true) }}
      />

      <Stack gap={1.5}>
        <SearchField value={shown.q} onSearch={(q) => go({ q }, 'replace')} />
        <Row justify="between" gap={2} wrap sx={{ rowGap: 0.5 }}>
          <Typography variant="body" sx={{ color: 'text.secondary', ...tabularNums }}>
            <output>
              {(count > 0 || query) && (
                <>
                  {plural(count, 'charge')}, {fmtMoney(roundCents(unlistedTotal + sumMoney(charges, (c) => c.amount)))}
                  {query && ' across every month'}.
                </>
              )}
            </output>
            {query && data.count > data.charges.length && ` Showing the newest ${data.charges.length}.`}
            {!query && waiting > 0 && (
              <>
                {' '}
                {waiting} not approved yet.{' '}
                <MuiLink component={Link} href={shown.ownerId ? `/briefing?ownerId=${shown.ownerId}` : '/briefing'}>
                  Review on Briefing
                </MuiLink>
              </>
            )}
          </Typography>
          <BankStatus />
        </Row>
      </Stack>

      <LoadingArea loading={loading}>
        {charges.length === 0 ? (
          <Stack align="start" gap={2} sx={{ py: 3 }}>
            <Stack gap={0.5}>
              <Typography variant="panelTitle" component="h2">
                {query ? `Nothing matches “${query}”` : `No charges in ${monthLabel(list.year, list.month)}`}
              </Typography>
              <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
                {query
                  ? 'Search looks at merchants, notes, categories and amounts in every month.'
                  : 'Charges show up here once your bank reports them.'}
              </Typography>
            </Stack>
            {!query && !data.hasLinkedBank && (
              <Button variant="outlined" startIcon={<AccountBalanceIcon />} onClick={() => setLinkOpen(true)}>
                Link a bank
              </Button>
            )}
          </Stack>
        ) : (
          <Box
            onKeyDown={onKeyDown}
            sx={{
              display: 'grid',
              gridTemplateColumns: besideList ? 'minmax(0, 1fr) 340px' : 'minmax(0, 1fr)',
              alignItems: 'start',
              gap: 3,
            }}
          >
            <SurfaceCard>
              {byDay(charges).map(([date, items], i) => (
                <Box key={date} component="section" aria-label={dayHeading(date, query !== '')}>
                  <Row
                    justify="between"
                    sx={{
                      height: 32,
                      px: 2.5,
                      bgcolor: 'background.sunken',
                      borderTop: i > 0 ? '1px solid' : 'none',
                      borderBottom: '1px solid',
                      borderColor: 'divider',
                      typography: 'label',
                      color: 'text.secondary',
                      ...tabularNums,
                    }}
                  >
                    <span>{dayHeading(date, query !== '')}</span>
                    {items.length > 1 && <span>{fmtMoney(sumMoney(items, (c) => c.amount))}</span>}
                  </Row>
                  {items.map((c) => (
                    <ChargeRow
                      key={c.id}
                      charge={c}
                      selected={c.id === openId}
                      narrow={besideList}
                      onSelect={() => setOpenId(c.id === openId ? null : c.id)}
                    />
                  ))}
                </Box>
              ))}
            </SurfaceCard>
            {besideList && (
              <Box
                component="aside"
                aria-label="Charge details"
                sx={{
                  position: 'sticky',
                  top: 76,
                  maxHeight: 'calc(100dvh - 92px)',
                  overflowY: 'auto',
                  p: 2.5,
                  bgcolor: 'background.paper',
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: radius.card,
                  boxShadow: shadow.raised,
                  transition: `opacity ${motion.fast}`,
                  '@starting-style': { opacity: 0 },
                }}
              >
                {details}
              </Box>
            )}
          </Box>
        )}
      </LoadingArea>

      <DetailsSheet label="Charge details" onClose={close}>
        {isPhone && details ? <Box sx={{ p: 2.5 }}>{details}</Box> : null}
      </DetailsSheet>

      {toDelete && (
        <DeleteTransactionDialog
          open={deleting != null}
          merchant={toDelete.merchant}
          amount={toDelete.amount}
          onClose={() => setDeleting(null)}
          onExited={doneDeleting}
          onConfirm={() => remove(toDelete)}
        />
      )}

      <AddTransactionDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        members={members}
        meId={me.id}
        onSubmit={async (input) => (await attempt(actions.createTransaction(input))).error ?? null}
      />

      <LinkBankDialog
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        members={members}
        meId={me.id}
        createLinkToken={async () => (await send(actions.createLinkToken({}))).data ?? null}
        onLinked={async (input) => !(await send(actions.linkBank(input))).error}
      />
    </Stack>
  )
}
