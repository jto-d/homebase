'use client'

import { useOptimistic, useRef, useState, useTransition } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import { MonthStepper } from '@/components/MonthStepper'
import { AppDialog, Row, Stack } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { budgetTotals, buildBudgetTree, roundCents, sumMoney, type BudgetNodeData, type BudgetTreeNode } from '@/lib/budget'
import { NEW_CATEGORY, NEW_GROUP, NEW_INCOME, NEW_LINE_ITEM } from '@/lib/budgetDefaults'
import { closeMonth, type Waiting } from '@/lib/closing'
import { addMonths, currentMonth, monthOrdinal, type MonthSel } from '@/lib/date'
import { fmtDollars, monthName } from '@/lib/format'
import { firstName } from '@/lib/members'
import { clearError, showDone, showError } from '@/lib/notify'
import type { SubscriptionData } from '@/lib/subscriptions'
import { space } from '@/lib/tokens'
import { useHeld } from '@/lib/useHeld'
import type { ActionResult } from '@/server/action'
import type { BudgetMonth } from '@/server/budget'
import { useHousehold } from '../HouseholdContext'
import { LoadingArea } from '../LoadingArea'
import { PageHeader } from '../PageHeader'
import { PanelLayout } from '../PanelLayout'
import { PersonSwitch } from '../PersonSwitch'
import { useUrlState } from '../useUrlState'
import { BudgetList } from './BudgetList'
import { DeleteNodeDialog, type PendingDelete } from './DeleteNodeDialog'
import { MonthNotices } from './MonthNotices'
import { MonthPlan, MonthSummary } from './MonthPanel'
import * as actions from './actions'

type Amounts = Record<string, number>

interface After {
  done?: () => void
}

const NONE: Amounts = {}
const NO_NAMES: Record<string, string> = {}

const waitingIn = ({ uncategorized, splitUndecided }: { uncategorized: Waiting; splitUndecided: Waiting }): Waiting => ({
  count: uncategorized.count + splitUndecided.count,
  total: sumMoney([uncategorized, splitUndecided], (w) => w.total),
})

export function BudgetView({
  month,
  ownerId,
  data,
  subscriptions,
}: {
  month: MonthSel
  ownerId: string
  data: BudgetMonth
  subscriptions: SubscriptionData
}) {
  const { me, members, budgetStart } = useHousehold()
  const { shown, go, loading } = useUrlState({ ...month, ownerId })
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)
  const [confirmCopy, setConfirmCopy] = useState<'partner' | 'lastMonth' | null>(null)
  const [toDelete, doneDeleting] = useHeld(pendingDelete)
  const [naming, setNaming] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  const [, startTransition] = useTransition()
  const [overrides, override] = useOptimistic(NONE, (prev, edits: Amounts) => ({ ...prev, ...edits }))
  const [names, showName] = useOptimistic(NO_NAMES, (prev, edit: Record<string, string>) => ({ ...prev, ...edit }))
  const [gone, hide] = useOptimistic<string[], string>([], (prev, id) => [...prev, id])
  const summary = useRef<HTMLDivElement>(null)
  const inMonth = (field: 'budget' | 'spent', id: string) => `${field}:${month.year}-${month.month}:${id}`

  const parentOf = new Map(data.nodes.map((n) => [n.id, n.parentId]))
  const isGone = (id: string | null | undefined): boolean => id != null && (gone.includes(id) || isGone(parentOf.get(id)))

  const nodes: BudgetNodeData[] = data.nodes.filter((n) => !isGone(n.id)).map((n) => {
    const spent = overrides[inMonth('spent', n.id)] ?? n.spent
    return {
      ...n,
      label: names[n.id] ?? n.label,
      budget: overrides[inMonth('budget', n.id)] ?? n.budget,
      annualLimit: (overrides[`limit:${n.id}`] ?? n.annualLimit) || null,
      spent,
      ytd: roundCents(n.ytd + spent - n.spent),
    }
  })
  const income = data.income.filter((i) => !gone.includes(i.id)).map((i) => ({
    ...i,
    label: names[i.id] ?? i.label,
    amount: overrides[`income:${i.id}`] ?? i.amount,
  }))

  const roots = buildBudgetTree(nodes)
  const totals = budgetTotals(roots, income)
  const monthOver = Math.round(totals.spendingRemaining) < 0
  const { empty } = totals
  const waiting = waitingIn(data)
  const last = addMonths(month, -1)
  const ahead = monthOrdinal(month) - monthOrdinal(currentMonth())
  const close = ahead < 0 ? closeMonth(roots, income, waiting) : null
  const lastClose = data.lastMonth && closeMonth(buildBudgetTree(data.lastMonth.nodes), income, waitingIn(data.lastMonth))
  const lastEmpty = data.lastMonth != null && lastClose == null

  function run(
    fire: () => Promise<ActionResult<unknown>>,
    { show, done }: After & { show?: () => void } = {}
  ) {
    startTransition(async () => {
      show?.()
      const result = await attempt(fire())
      if (result.error) return showError(result.error)
      clearError()
      done?.()
    })
  }

  const focusSummary = () => summary.current?.focus({ preventScroll: true })

  function add(parentId: string | null) {
    const parent = nodes.find((n) => n.id === parentId)
    const kind = !parent ? NEW_GROUP : parent.parentId == null ? NEW_CATEGORY : NEW_LINE_ITEM
    addNew(() => actions.addNode({ ownerId, parentId, ...kind }))
  }

  async function addNew(fire: () => Promise<ActionResult<string>>) {
    if (adding) return
    setAdding(true)
    const { data: id, error } = await attempt(fire())
    setAdding(false)
    if (error) return showError(error)
    clearError()
    setNaming(id ?? null)
  }

  const addIncome = () => addNew(() => actions.addIncome({ ownerId, ...NEW_INCOME, amount: 0 }))

  function removeIncome({ id, label, amount }: { id: string; label: string; amount: number }) {
    focusSummary()
    run(() => actions.removeIncome({ id }), {
      show: () => hide(id),
      done: () => showDone(`Removed ${label}.`, () => run(() => actions.addIncome({ ownerId, label, amount }))),
    })
  }

  function remove(id: string) {
    const { parentId = null } = nodes.find((n) => n.id === id) ?? {}
    const parent = nodes.find((n) => n.id === parentId)
    const inside = nodes.filter((n) => n.parentId === parentId)
    const givesBack = parent?.parentId != null && inside.length === 1
    requestAnimationFrame(focusSummary)
    run(() => actions.deleteNode({ id }), {
      show: () => {
        hide(id)
        if (givesBack) override({ [inMonth('budget', parent.id)]: inside[0]!.budget })
      },
    })
  }

  const contribute = (items: { id: string; amount: number }[], after?: After) =>
    run(() => actions.setContributed({ ...month, items }), {
      show: () => override(Object.fromEntries(items.map((i) => [inMonth('spent', i.id), i.amount]))),
      ...after,
    })

  const setLimit = ({ id, label, annualLimit: before }: BudgetTreeNode, annualLimit: number) => {
    const save = (value: number, after?: After) =>
      run(() => actions.setAnnualLimit({ id, annualLimit: value }), { show: () => override({ [`limit:${id}`]: value }), ...after })
    save(annualLimit, {
      done: () => {
        if (annualLimit === 0) showDone(`Removed the yearly limit for ${label}.`, () => save(before!))
      },
    })
  }

  function settle() {
    if (!close) return
    const before = close.moves.map(({ line }) => ({ id: line.id, amount: line.spent }))
    const after = close.moves.map(({ line, amount }) => ({ id: line.id, amount: roundCents(line.spent + amount) }))
    focusSummary()
    contribute(after, {
      done: () => showDone(`Marked ${fmtDollars(close.toMove)} as moved.`, () => contribute(before)),
    })
  }

  const copyLastMonth = () =>
    run(() => actions.copyBudgetFromLastMonth({ ownerId, ...month }), {
      done: () => showDone(`Copied ${monthName(last)}’s amounts.`),
    })

  function copyFromNotice() {
    focusSummary()
    copyLastMonth()
  }

  const viewed = members.find((m) => m.id === ownerId)
  const other = members.find((m) => m.id !== ownerId)
  const partnerSource = other && other.id !== me.id ? `${firstName(other)}’s` : 'your'
  const canCopy = budgetStart == null || monthOrdinal(month) > monthOrdinal(budgetStart)
  const briefingHref = `/briefing?ownerId=${ownerId}`
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const shared = { month, totals, subscriptions, ownerId }
  const notices = (
    <MonthNotices
      month={month}
      empty={empty}
      onCopy={canCopy && !lastEmpty ? copyFromNotice : undefined}
      lastClose={ahead === 0 ? lastClose : null}
      onOpenLast={() => go(last)}
      waiting={close ? null : waiting}
      briefingHref={briefingHref}
    />
  )
  const plan = (
    <MonthPlan
      {...shared}
      income={income}
      adding={adding}
      naming={naming}
      onNaming={() => setNaming(null)}
      onAddIncome={addIncome}
      onRenameIncome={(id, label) => run(() => actions.renameIncome({ id, label }), { show: () => showName({ [id]: label }) })}
      onSetIncome={(id, amount) =>
        run(() => actions.setIncomeAmount({ id, amount }), { show: () => override({ [`income:${id}`]: amount }) })
      }
      onRemoveIncome={removeIncome}
    />
  )

  return (
    <Stack sx={{ flex: 1 }}>
      <PageHeader
        heading={<MonthStepper title="Budget" value={shown} onChange={go} min={budgetStart} />}
        people={other && <PersonSwitch value={shown.ownerId} onChange={(id) => go({ ownerId: id })} />}
        menu={[
          {
            label: `Copy ${monthName(last)}’s amounts`,
            disabled: loading || !canCopy,
            onClick: empty ? copyLastMonth : () => setConfirmCopy('lastMonth'),
          },
          ...(other
            ? [{ label: `Copy ${partnerSource} amounts`, disabled: loading, onClick: () => setConfirmCopy('partner') }]
            : []),
          { label: 'Add group', disabled: loading, onClick: () => add(null) },
          { label: 'Add income', disabled: loading, onClick: addIncome },
        ]}
      />

      <LoadingArea loading={loading}>
        <PanelLayout
          above
          label="Month summary"
          panel={
            <>
              <MonthSummary
                {...shared}
                roots={roots}
                monthOver={monthOver}
                close={close}
                waitingCount={waiting.count}
                dailySpend={data.dailySpend}
                briefingHref={briefingHref}
                summaryRef={summary}
                notices={isPhone && notices}
                onSettle={settle}
              />
              {!isPhone && plan}
            </>
          }
        >
          {!isPhone && notices}
          <BudgetList
            ownerId={ownerId}
            roots={roots}
            monthOver={monthOver}
            adding={adding}
            naming={naming}
            onNaming={() => setNaming(null)}
            onAdd={add}
            onRename={(id, label) => run(() => actions.renameNode({ id, label }), { show: () => showName({ [id]: label }) })}
            onDelete={({ id, label, children }) =>
              setPendingDelete({ id, label, childCount: children.reduce((sum, c) => sum + 1 + c.children.length, 0) })
            }
            onBudget={({ id, expected }, budget) =>
              run(() => actions.setNodeBudget({ id, ...month, budget }), {
                show: () => override({ [inMonth('budget', id)]: budget ?? expected?.total ?? 0 }),
              })
            }
            onSpent={(id, amount) => contribute([{ id, amount }])}
            onLimit={setLimit}
          />
          {isPhone && <Box sx={{ mt: 2 }}>{plan}</Box>}
        </PanelLayout>
      </LoadingArea>

      {toDelete && (
        <DeleteNodeDialog
          open={pendingDelete != null}
          node={toDelete}
          shared={other != null}
          onClose={() => setPendingDelete(null)}
          onExited={doneDeleting}
          onConfirm={() => {
            setPendingDelete(null)
            remove(toDelete.id)
          }}
        />
      )}

      <AppDialog
        open={confirmCopy === 'lastMonth'}
        onClose={() => setConfirmCopy(null)}
        title={`Copy ${monthName(last)}’s amounts`}
        width={400}
      >
        <Box sx={{ px: space.dialogInset, pb: 0.5 }}>
          <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
            {monthName(last)}’s amounts replace {monthName(month)}’s. Categories stay as they are. This can’t be
            undone.
          </Typography>
        </Box>
        <Row justify="end" gap={1.25} sx={{ px: space.dialogInset, pt: 2, pb: 2.5 }}>
          <Button variant="subtle" size="small" onClick={() => setConfirmCopy(null)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            size="small"
            onClick={() => {
              setConfirmCopy(null)
              copyLastMonth()
            }}
          >
            Copy amounts
          </Button>
        </Row>
      </AppDialog>

      {other && (
        <AppDialog
          open={confirmCopy === 'partner'}
          onClose={() => setConfirmCopy(null)}
          title={`Copy ${partnerSource} amounts`}
            width={400}
        >
          <Box sx={{ px: space.dialogInset, pb: 0.5 }}>
            <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
              {ownerId === me.id ? `${firstName(other)}’s` : 'Your'} amounts for {monthName(month)} replace{' '}
              {ownerId === me.id ? 'yours' : `${firstName(viewed ?? me)}’s`}. This can’t be undone.
            </Typography>
          </Box>
          <Row justify="end" gap={1.25} sx={{ px: space.dialogInset, pt: 2, pb: 2.5 }}>
            <Button variant="subtle" size="small" onClick={() => setConfirmCopy(null)}>
              Cancel
            </Button>
            <Button
              variant="contained"
              size="small"
              onClick={() => {
                setConfirmCopy(null)
                run(() => actions.copyBudgetFrom({ fromOwnerId: other.id, toOwnerId: ownerId, ...month }))
              }}
            >
              Copy amounts
            </Button>
          </Row>
        </AppDialog>
      )}
    </Stack>
  )
}
