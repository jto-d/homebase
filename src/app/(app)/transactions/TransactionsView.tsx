'use client'

import { useCallback, useLayoutEffect, useOptimistic, useRef, useState, useTransition } from 'react'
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
import { Band, EmptyState, Row, Stack } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { roundCents, sumMoney } from '@/lib/budget'
import { monthOrdinal, type MonthSel } from '@/lib/date'
import { dayHeading, fmtMoney, monthLabel, plural } from '@/lib/format'
import { clearError, showDone, showError } from '@/lib/notify'
import { tabularNums } from '@/lib/sx'
import { useHeld } from '@/lib/useHeld'
import type { ActionResult } from '@/server/action'
import type { RefundChange } from '@/server/refunds'
import type { Charge, Transactions } from '@/server/transactions'
import { BankAlerts, BankUpdated } from '../BankStatus'
import { DetailsSheet } from '../DetailsSheet'
import { useHousehold } from '../HouseholdContext'
import { LoadingArea } from '../LoadingArea'
import { PageHeader } from '../PageHeader'
import { PanelLayout } from '../PanelLayout'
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
  const { me, partner, members, budgetStart, banks } = useHousehold()
  const { shown, go, loading } = useUrlState(list)
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const [addOpen, setAddOpen] = useState(false)
  const [adding, doneAdding] = useHeld(addOpen || null)
  const [linkOpen, setLinkOpen] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Charge | null>(null)
  const [toDelete, doneDeleting] = useHeld(deleting)
  const [, startTransition] = useTransition()
  const [edits, showEdit] = useOptimistic(NONE, (prev, [id, edit]: [string, Edit]) => ({
    ...prev,
    [id]: { ...prev[id], ...edit },
  }))

  const page = useRef<HTMLDivElement>(null)
  const steppedTo = useRef<number | null>(null)
  const loadedMonth = monthOrdinal(list)
  useLayoutEffect(() => {
    if (steppedTo.current === loadedMonth) page.current?.closest('main')?.scrollTo(0, 0)
    steppedTo.current = null
  }, [loadedMonth])

  function step(month: MonthSel) {
    steppedTo.current = monthOrdinal(month)
    go({ ...month, q: '' })
  }

  const query = list.q.trim()
  const charges = data.charges.filter((c) => !edits[c.id]?.gone).map((c) => (edits[c.id] ? { ...c, ...edits[c.id] } : c))
  const open = charges.find((c) => c.id === openId) ?? null
  const besideList = open != null && !isPhone
  const waiting = charges.filter((c) => !c.filed).length
  const unlistedTotal = data.total - sumMoney(data.charges, (c) => c.amount)
  const count = data.count - (data.charges.length - charges.length)

  const toggle = useCallback((id: string) => setOpenId((now) => (now === id ? null : id)), [])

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
    <Stack ref={page} sx={{ flex: 1 }}>
      <PageHeader
        heading={
          <MonthStepper title="Transactions" value={shown} onChange={step} min={budgetStart} />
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

      <Row wrap sx={{ minHeight: 40, px: 2.5, columnGap: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <SearchField value={shown.q} onSearch={(q) => go({ q }, 'replace')} />
        <Row wrap sx={{ flex: { md: 1 }, justifyContent: { md: 'flex-end' }, columnGap: 2, pt: { md: 0.5 }, pb: { xs: 1.5, md: 0.5 } }}>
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
          <BankUpdated />
        </Row>
      </Row>
      {banks.some((b) => b.syncError) && (
        <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <BankAlerts />
        </Box>
      )}

      <LoadingArea loading={loading}>
        {charges.length === 0 ? (
          <EmptyState
            title={query ? `Nothing matches “${query}”` : `No charges in ${monthLabel(list.year, list.month)}`}
            action={
              !query &&
              !data.hasLinkedBank && (
                <Button variant="outlined" startIcon={<AccountBalanceIcon />} onClick={() => setLinkOpen(true)}>
                  Link a bank
                </Button>
              )
            }
          >
            {query
              ? 'Search looks at merchants, notes, categories and amounts in every month.'
              : 'Charges show up here once your bank reports them.'}
          </EmptyState>
        ) : (
          <PanelLayout
            onKeyDown={onKeyDown}
            label="Charge details"
            panel={besideList ? <Box sx={{ p: 2.5 }}>{details}</Box> : null}
          >
            {byDay(charges).map(([date, items]) => (
              <Box
                key={date}
                component="section"
                aria-label={dayHeading(date, query !== '')}
                sx={{ contentVisibility: 'auto', containIntrinsicHeight: `auto ${32 + items.length * (isPhone ? 53 : 36)}px` }}
              >
                <Band title={dayHeading(date, query !== '')}>{items.length > 1 && <span>{fmtMoney(sumMoney(items, (c) => c.amount))}</span>}</Band>
                {items.map((c) => (
                  <ChargeRow
                    key={c.id}
                    charge={c}
                    selected={c.id === openId}
                    narrow={besideList}
                    onSelect={toggle}
                  />
                ))}
              </Box>
            ))}
          </PanelLayout>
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

      {adding && (
        <AddTransactionDialog
          open={addOpen}
          onClose={() => setAddOpen(false)}
          onExited={doneAdding}
          members={members}
          meId={me.id}
          onSubmit={async (input) => (await attempt(actions.createTransaction(input))).error ?? null}
        />
      )}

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
