'use client'

import { useOptimistic, useRef, useState, useTransition } from 'react'
import { useSearchParams } from 'next/navigation'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/AddOutlined'
import { Row, Stack, SurfaceCard } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { sumMoney } from '@/lib/budget'
import { today, type MonthSel } from '@/lib/date'
import { fmtDollars, fmtMoney, fmtNearDay, monthLabel, monthName, plural } from '@/lib/format'
import { firstName } from '@/lib/members'
import { clearError, showDone, showError } from '@/lib/notify'
import {
  EVERYONE,
  hasShare,
  isDueIn,
  monthTotal,
  nextFrom,
  shareOf,
  SUBSCRIPTION_TYPES,
  trackSubscriptions,
  yearlyShare,
  yearlyTotal,
  type SubscriptionData,
  type SubscriptionType,
  type TrackedSubscription,
} from '@/lib/subscriptions'
import { focusOutline, tabularNums } from '@/lib/sx'
import type { ActionResult } from '@/server/action'
import { useHousehold } from '../HouseholdContext'
import { PageHeader } from '../PageHeader'
import { PersonSwitch } from '../PersonSwitch'
import * as actions from './actions'
import { CancelledList } from './CancelledList'
import { SubscriptionDialog, type Editing } from './SubscriptionDialog'
import { columns, rowId, SubscriptionRow } from './SubscriptionRow'
import { YearGraph, YearGraphKey } from './YearGraph'

const HEADING = 'subscriptions-heading'
const LIST = 'subscriptions-list'
const focusOn = (id: string) => setTimeout(() => document.getElementById(id)?.focus({ preventScroll: true }))

const line = { borderBottom: '1px solid', borderColor: 'divider' }

export function SubscriptionsView({ data, budgetLine }: { data: SubscriptionData; budgetLine: string | null }) {
  const { me, partner, members } = useHousehold()
  const asked = useSearchParams().get('ownerId')
  const view = partner ? (members.find((m) => m.id === asked)?.id ?? EVERYONE) : me.id
  const [editing, setEditing] = useState<Editing | null>(null)
  const [month, setMonth] = useState<MonthSel | null>(null)
  const addedElsewhere = useRef(false)
  const [, startTransition] = useTransition()
  const [gone, hide] = useOptimistic<string[], string>([], (prev, id) => [...prev, id])

  const all = trackSubscriptions(data, today()).filter((s) => !gone.includes(s.id))
  const mine = all.filter((s) => hasShare(s, view))
  const active = mine.filter((s) => !s.cancelledOn)
  const cancelled = mine.filter((s) => s.cancelledOn)
  const groups = SUBSCRIPTION_TYPES.map((type) => {
    const subs = active.filter((s) => s.type === type).sort((a, b) => yearlyShare(b, view) - yearlyShare(a, view))
    return { type, yearly: yearlyTotal(subs, view), subs: month ? subs.filter((s) => isDueIn(s, month)) : subs }
  })
    .filter((g) => g.subs.length > 0)
    .sort((a, b) => b.yearly - a.yearly)
  const shown = groups.flatMap((g) => g.subs)

  const setView = (id: string) => window.history.pushState(null, '', id === EVERYONE ? '/subscriptions' : `?ownerId=${id}`)

  function run(send: () => Promise<ActionResult<unknown>>, { hiding, done }: { hiding?: string; done?: () => void } = {}) {
    startTransition(async () => {
      if (hiding) hide(hiding)
      const result = await attempt(send())
      if (result.error) return showError(result.error)
      clearError()
      done?.()
    })
  }

  function leave({ id }: TrackedSubscription) {
    const at = shown.findIndex((s) => s.id === id)
    const neighbor = shown[at + 1] ?? shown[at - 1]
    setEditing(null)
    focusOn(neighbor ? rowId(neighbor.id) : HEADING)
  }

  function markCancelled(sub: TrackedSubscription) {
    leave(sub)
    const saves = yearlyShare(sub, view)
    run(() => actions.cancel({ id: sub.id, on: today() }), {
      hiding: sub.id,
      done: () =>
        showDone(`Marked ${sub.name} as cancelled.${saves > 0 ? ` That’s ${fmtDollars(saves)} a year.` : ''}`, () =>
          run(() => actions.cancel({ id: sub.id, on: null }))
        ),
    })
  }

  function remove(sub: TrackedSubscription) {
    leave(sub)
    const { name, price, yearly, next: nextDate, billDay, partnerPercent, names, unseen, cancelledOn, since, inBudget, ownerId } = sub
    const type = sub.type as SubscriptionType
    run(() => actions.remove({ id: sub.id }), {
      hiding: sub.id,
      done: () =>
        showDone(`Deleted ${name}.`, () =>
          run(() =>
            actions.add({ name, type, price, yearly, nextDate, billDay, partnerPercent, names, unseen, cancelledOn, since, inBudget, ownerId })
          )
        ),
    })
  }

  function keep(sub: TrackedSubscription) {
    const { id, name, price, next, unseen } = sub
    const nextDate = nextFrom(sub, today())
    setEditing(null)
    run(() => actions.move({ id, nextDate, price, unseen: true }), {
      done: () =>
        showDone(`Kept ${name}. Next charge ${fmtNearDay(nextDate)}.`, () =>
          run(() => actions.move({ id, nextDate: next, price, unseen }))
        ),
    })
  }

  function addBack(sub: TrackedSubscription) {
    focusOn(HEADING)
    run(() => actions.move({ id: sub.id, nextDate: nextFrom(sub, today()), price: sub.price, unseen: sub.unseen }), {
      done: () => showDone(`${sub.name} is back on the list.`),
    })
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const at = shown.findIndex((s) => rowId(s.id) === document.activeElement?.id)
    const next = at < 0 ? undefined : shown[at + (e.key === 'ArrowDown' ? 1 : -1)]
    if (!next) return
    e.preventDefault()
    document.getElementById(rowId(next.id))?.focus()
  }

  const nothing = mine.length === 0
  return (
    <Stack gap={3}>
      <PageHeader
        heading={
          <Typography id={HEADING} tabIndex={-1} variant="pageTitle" sx={focusOutline}>
            Subscriptions
          </Typography>
        }
        people={partner && all.length > 0 && <PersonSwitch everyone={EVERYONE} value={view} onChange={setView} />}
        add={{ label: 'Add subscription', onClick: () => setEditing('new') }}
      />

      {nothing && all.length > 0 && partner && (
        <Typography variant="paragraph" sx={{ py: 3, color: 'text.secondary' }}>
          {view === me.id ? 'You don’t' : `${firstName(partner)} doesn’t`} pay for any subscriptions.
        </Typography>
      )}
      {all.length === 0 && (
        <Stack align="start" gap={2} sx={{ py: 3 }}>
          <Stack gap={0.5}>
            <Typography variant="panelTitle" component="h2">
              No subscriptions yet
            </Typography>
            <Typography variant="paragraph" sx={{ maxWidth: '52ch', color: 'text.secondary', textWrap: 'pretty' }}>
              Ask your agent to fill this in from your past charges, or add one yourself. You’ll see what everything costs a year.
            </Typography>
          </Stack>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={() => setEditing('new')}>
            Add subscription
          </Button>
        </Stack>
      )}

      {!nothing && (
        <Box onKeyDown={handleKeyDown}>
          <SurfaceCard>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: active.length > 0 ? '232px minmax(0, 1fr)' : 'minmax(0, 1fr)' },
                alignItems: 'end',
                columnGap: 3.5,
                rowGap: 2,
                px: 2.5,
                pt: 2.5,
                pb: active.length > 0 ? 1.5 : 2.5,
                ...line,
              }}
            >
              <Stack gap={1.5} sx={{ alignSelf: 'start' }}>
                <YearTotal subs={active} view={view} />
                {active.length > 0 && <YearGraphKey />}
              </Stack>
              {active.length > 0 && <YearGraph subs={active} view={view} month={month} onPick={setMonth} />}
            </Box>
            {month && (
              <Row justify="between" gap={2} sx={{ minHeight: 48, px: 2.5, ...line, ...tabularNums }}>
                <Typography variant="panelTitle" component="h2">
                  {monthLabel(month.year, month.month)}, {fmtDollars(monthTotal(active, view, month))}
                </Typography>
                <Button
                  variant="subtle"
                  size="small"
                  onClick={() => {
                    setMonth(null)
                    focusOn(LIST)
                  }}
                  sx={{ mr: -1.25 }}
                >
                  Show everything
                </Button>
              </Row>
            )}
            {groups.length > 0 && (
              <Box
                aria-hidden
                sx={{
                  display: { xs: 'none', md: 'grid' },
                  gridTemplateColumns: columns(partner != null),
                  columnGap: 2,
                  px: 2.5,
                  py: 1.25,
                  typography: 'label',
                  color: 'text.secondary',
                  ...line,
                }}
              >
                <span>Name</span>
                <span>{month ? 'Charge' : 'Next charge'}</span>
                {partner && (
                  <>
                    <span />
                    <span>{view === EVERYONE ? 'Split' : 'Full price'}</span>
                  </>
                )}
                <Box component="span" sx={{ textAlign: 'end' }}>
                  {partner && view !== EVERYONE ? 'Share' : 'Price'}
                </Box>
                <Box component="span" sx={{ textAlign: 'end' }}>
                  A year
                </Box>
              </Box>
            )}
            <Box id={LIST} tabIndex={-1} sx={focusOutline}>
              {groups.map(({ type, yearly, subs }, i) => (
                <Box key={type} component="section" aria-label={type}>
                  <Row
                    justify="between"
                    sx={{
                      height: 32,
                      px: 2.5,
                      bgcolor: 'background.sunken',
                      borderTop: i > 0 ? '1px solid' : 0,
                      typography: 'label',
                      color: 'text.secondary',
                      ...line,
                      ...tabularNums,
                    }}
                  >
                    <span>{type}</span>
                    {subs.some((s) => s.price != null) && (
                      <span>{month ? `${fmtMoney(sumMoney(subs, (s) => shareOf(s, view)))} in ${monthName(month)}` : `${fmtDollars(yearly)} a year`}</span>
                    )}
                  </Row>
                  {subs.map((s) => (
                    <SubscriptionRow key={s.id} sub={s} view={view} month={month} paired={partner != null} onOpen={() => setEditing(s)} />
                  ))}
                </Box>
              ))}
            </Box>
            {!month && <CancelledList subs={cancelled} view={view} first={groups.length === 0} onAddBack={addBack} />}
          </SurfaceCard>
        </Box>
      )}

      <SubscriptionDialog
        editing={editing}
        budgetLine={budgetLine}
        onClose={() => setEditing(null)}
        onSave={async (input, sub) => {
          const result = await attempt<unknown>(sub ? actions.edit({ id: sub.id, ...input }) : actions.add(input))
          if (result.error) return result.error
          if (!sub) {
            setMonth(null)
            addedElsewhere.current = !hasShare({ ...input, payerId: input.ownerId ?? members[0]!.id }, view)
            showDone(`Added ${input.name.trim()}.`)
          }
          return null
        }}
        onExited={() => {
          if (addedElsewhere.current) setView(EVERYONE)
          addedElsewhere.current = false
        }}
        onCancelled={markCancelled}
        onStillPaying={keep}
        onDelete={remove}
      />
    </Stack>
  )
}

function YearTotal({ subs, view }: { subs: TrackedSubscription[]; view: string }) {
  const { me, partner } = useHousehold()
  const total = yearlyTotal(subs, view)
  const unknown = subs.filter((s) => s.price == null).length
  const about = `bout ${fmtDollars(total / 12)} a month for ${plural(subs.length, 'subscription')}.`
  const words =
    subs.length === 0
      ? 'Nothing active.'
      : !partner || view === EVERYONE
        ? `A${about}`
        : `${view === me.id ? 'Your' : `${firstName(partner)}’s`} share: a${about}`
  return (
    <Stack gap={0.75}>
      <Row align="baseline" gap={0.75}>
        <Typography variant="statXl">{fmtDollars(total)}</Typography>
        <Typography variant="body" sx={{ color: 'text.secondary' }}>
          a year
        </Typography>
      </Row>
      <Typography variant="body" sx={{ color: 'text.secondary', textWrap: 'pretty', ...tabularNums }}>
        {words}
        {unknown > 0 && ` ${unknown === 1 ? 'One price is' : `${unknown} prices are`} missing, so the total is higher.`}
      </Typography>
    </Stack>
  )
}
