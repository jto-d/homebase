'use client'

import { useOptimistic, useRef, useState, useTransition } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { toast } from 'sonner'
import { MonthStepper } from '@/components/MonthStepper'
import { AppDialog, Row, Stack } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { budgetTotals, buildBudgetTree, roundCents, sumMoney, type BudgetNodeData, type BudgetTreeNode } from '@/lib/budget'
import { NEW_CATEGORY, NEW_GROUP, NEW_INCOME, NEW_LINE_ITEM } from '@/lib/budgetDefaults'
import { closeMonth, type Waiting } from '@/lib/closing'
import { addMonths, currentMonth, monthOrdinal, type MonthSel } from '@/lib/date'
import { fmtDollars, monthLabel, monthName } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { radius, space } from '@/lib/tokens'
import type { ActionResult } from '@/server/action'
import type { BudgetMonth } from '@/server/budget'
import { useHousehold } from '../HouseholdContext'
import { LoadingArea } from '../LoadingArea'
import { PageHeader } from '../PageHeader'
import { PersonSwitch } from '../PersonSwitch'
import { useUrlState } from '../useUrlState'
import { BudgetList } from './BudgetList'
import { DeleteNodeDialog, type PendingDelete } from './DeleteNodeDialog'
import { MonthNotices } from './MonthNotices'
import { MonthPanel } from './MonthPanel'
import * as actions from './actions'

type Amounts = Record<string, number>

interface After {
  done?: () => void
  fail?: (message: string) => void
}

const NONE: Amounts = {}
const NO_NAMES: Record<string, string> = {}

const waitingIn = ({ uncategorized, splitUndecided }: { uncategorized: Waiting; splitUndecided: Waiting }): Waiting => ({
  count: uncategorized.count + splitUndecided.count,
  total: sumMoney([uncategorized, splitUndecided], (w) => w.total),
})

const tellWithUndo = (message: string, undo: () => void) =>
  toast(message, { duration: 20_000, action: { label: 'Undo', onClick: undo } })
const toastError = (message: string) => toast.error(message, { duration: Infinity, closeButton: true })

export function BudgetView({
  month,
  ownerId,
  data,
}: {
  month: MonthSel
  ownerId: string
  data: BudgetMonth
}) {
  const { me, members, budgetStart } = useHousehold()
  const { shown, go, loading } = useUrlState({ ...month, ownerId })
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)
  const [confirmCopy, setConfirmCopy] = useState<'partner' | 'lastMonth' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [, startTransition] = useTransition()
  const [overrides, override] = useOptimistic(NONE, (prev, edits: Amounts) => ({ ...prev, ...edits }))
  const [names, showName] = useOptimistic(NO_NAMES, (prev, edit: Record<string, string>) => ({ ...prev, ...edit }))
  const summary = useRef<HTMLDivElement>(null)
  const inMonth = (field: 'budget' | 'spent', id: string) => `${field}:${month.year}-${month.month}:${id}`

  const nodes: BudgetNodeData[] = data.nodes.map((n) => {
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
  const income = data.income.map((i) => ({
    ...i,
    label: names[i.id] ?? i.label,
    amount: overrides[`income:${i.id}`] ?? i.amount,
  }))

  const roots = buildBudgetTree(nodes)
  const totals = budgetTotals(roots, income)
  const monthOver = Math.round(totals.spendingRemaining) < 0
  const empty = totals.budgeted === 0
  const waiting = waitingIn(data)
  const last = addMonths(month, -1)
  const ahead = monthOrdinal(month) - monthOrdinal(currentMonth())
  const close = ahead < 0 ? closeMonth(roots, income, waiting) : null
  const lastClose = data.lastMonth && closeMonth(buildBudgetTree(data.lastMonth.nodes), income, waitingIn(data.lastMonth))
  const lastEmpty = data.lastMonth != null && lastClose == null

  function run(
    fire: () => Promise<ActionResult<unknown>>,
    { show, done, fail = setError }: After & { show?: () => void } = {}
  ) {
    startTransition(async () => {
      show?.()
      const result = await attempt(fire())
      if (result.error) return fail(result.error)
      setError(null)
      done?.()
    })
  }

  const focusSummary = () => summary.current?.focus({ preventScroll: true })

  function add(parentId: string | null) {
    const parent = nodes.find((n) => n.id === parentId)
    const kind = !parent ? NEW_GROUP : parent.parentId == null ? NEW_CATEGORY : NEW_LINE_ITEM
    run(() => actions.addNode({ ownerId, parentId, ...kind }))
  }

  const addIncome = () => run(() => actions.addIncome({ ownerId, ...NEW_INCOME, amount: 0 }))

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
        if (annualLimit === 0) tellWithUndo(`Removed the yearly limit for ${label}.`, () => save(before!, { fail: toastError }))
      },
    })
  }

  function settle() {
    if (!close) return
    const before = close.moves.map(({ line }) => ({ id: line.id, amount: line.spent }))
    const after = close.moves.map(({ line, amount }) => ({ id: line.id, amount: roundCents(line.spent + amount) }))
    focusSummary()
    contribute(after, {
      done: () => tellWithUndo(`Marked ${fmtDollars(close.toMove)} as moved.`, () => contribute(before, { fail: toastError })),
    })
  }

  const copyLastMonth = () =>
    run(() => actions.copyBudgetFromLastMonth({ ownerId, ...month }), {
      done: () => toast(`Copied ${monthName(last)}’s amounts.`),
    })

  function copyFromNotice() {
    focusSummary()
    copyLastMonth()
  }

  const viewed = members.find((m) => m.id === ownerId)
  const other = members.find((m) => m.id !== ownerId)
  const canCopy = budgetStart == null || monthOrdinal(month) > monthOrdinal(budgetStart)
  const briefingHref = `/briefing?ownerId=${ownerId}`

  return (
    <Stack gap={2}>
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
            ? [{ label: `Copy from ${memberLabel(other)}`, disabled: loading, onClick: () => setConfirmCopy('partner') }]
            : []),
          { label: 'Add group', disabled: loading, onClick: () => add(null) },
          { label: 'Add income', disabled: loading, onClick: addIncome },
        ]}
      />

      {error && (
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <LoadingArea loading={loading}>
        <Box
          sx={{
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: radius.field,
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 336px' },
          }}
        >
          <Box sx={{ order: { xs: 2, md: 1 }, minWidth: 0 }}>
            <MonthNotices
              month={month}
              empty={empty}
              onCopy={canCopy && !lastEmpty ? copyFromNotice : undefined}
              lastClose={ahead === 0 ? lastClose : null}
              onOpenLast={() => go(last)}
              waiting={close ? null : waiting}
              briefingHref={briefingHref}
            />
            <BudgetList
              roots={roots}
              monthOver={monthOver}
              onAdd={add}
              onRename={(id, label) => run(() => actions.renameNode({ id, label }), { show: () => showName({ [id]: label }) })}
              onDelete={({ id, label, children }) =>
                setPendingDelete({ id, label, childCount: children.reduce((sum, c) => sum + 1 + c.children.length, 0) })
              }
              onBudget={(id, budget) =>
                run(() => actions.setNodeBudget({ id, ...month, budget }), { show: () => override({ [inMonth('budget', id)]: budget }) })
              }
              onSpent={(id, amount) => contribute([{ id, amount }])}
              onLimit={setLimit}
            />
          </Box>
          <MonthPanel
            month={month}
            roots={roots}
            totals={totals}
            monthOver={monthOver}
            close={close}
            waitingCount={waiting.count}
            dailySpend={data.dailySpend}
            income={income}
            briefingHref={briefingHref}
            summaryRef={summary}
            onSettle={settle}
            onAddIncome={addIncome}
            onRenameIncome={(id, label) => run(() => actions.renameIncome({ id, label }), { show: () => showName({ [id]: label }) })}
            onSetIncome={(id, amount) =>
              run(() => actions.setIncomeAmount({ id, amount }), { show: () => override({ [`income:${id}`]: amount }) })
            }
            onRemoveIncome={(id) => run(() => actions.removeIncome({ id }))}
          />
        </Box>
      </LoadingArea>

      <DeleteNodeDialog
        node={pendingDelete}
        shared={other != null}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          const id = pendingDelete?.id
          setPendingDelete(null)
          if (id) run(() => actions.deleteNode({ id }))
        }}
      />

      <AppDialog
        open={confirmCopy === 'lastMonth'}
        onClose={() => setConfirmCopy(null)}
        title="Copy from last month"
        subtitle={monthLabel(month.year, month.month)}
        width={400}
      >
        <Box sx={{ px: space.dialogInset, pb: 0.5 }}>
          <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
            Last month&apos;s amounts replace this month&apos;s. Categories stay as they are. This
            cannot be undone.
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
          title={`Copy ${memberLabel(other)}'s budget`}
          subtitle={monthLabel(month.year, month.month)}
          width={400}
        >
          <Box sx={{ px: space.dialogInset, pb: 0.5 }}>
            <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
              Their amounts for this month replace{' '}
              {ownerId === me.id ? 'yours' : `${memberLabel(viewed ?? me)}'s`}. This cannot be undone.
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
