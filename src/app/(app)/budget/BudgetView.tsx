'use client'

import { useMemo, useOptimistic, useState, useTransition } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MuiLink from '@mui/material/Link'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import Link from 'next/link'
import { MemberAvatar } from '@/components/MemberAvatar'
import { MonthStepper } from '@/components/MonthStepper'
import { AppDialog, Row, Segmented, Stack } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { budgetTotals, buildBudgetTree, type BudgetNodeData } from '@/lib/budget'
import { NEW_CATEGORY, NEW_GROUP, NEW_INCOME, NEW_LINE_ITEM } from '@/lib/budgetDefaults'
import { monthOrdinal, type MonthSel } from '@/lib/date'
import { fmtMoney, monthLabel } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { icon, radius, space } from '@/lib/tokens'
import type { ActionResult } from '@/server/action'
import type { BudgetMonth } from '@/server/budget'
import { useHousehold } from '../HouseholdContext'
import { LoadingArea } from '../LoadingArea'
import { useUrlState } from '../useUrlState'
import { BudgetedPanel } from './BudgetedPanel'
import { BudgetLedger, type LedgerHandlers } from './BudgetLedger'
import { DeleteNodeDialog, type PendingDelete } from './DeleteNodeDialog'
import { IncomePanel } from './IncomePanel'
import { SummaryStrip } from './SummaryStrip'
import * as actions from './actions'

const NONE: Record<string, number> = {}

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
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)
  const [confirmCopy, setConfirmCopy] = useState<'partner' | 'lastMonth' | null>(null)
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [, startTransition] = useTransition()
  const [overrides, override] = useOptimistic(NONE, (prev, edit: { key: string; value: number }) => ({
    ...prev,
    [edit.key]: edit.value,
  }))

  const nodes: BudgetNodeData[] = useMemo(
    () =>
      data.nodes.map((n) => ({
        ...n,
        budget: overrides[n.id] ?? n.budget,
        annualLimit: overrides[`limit:${n.id}`] ?? n.annualLimit,
        spent: overrides[`spent:${n.id}`] ?? n.spent,
      })),
    [data.nodes, overrides]
  )
  const income = useMemo(
    () => data.income.map((i) => ({ ...i, amount: overrides[i.id] ?? i.amount })),
    [data.income, overrides]
  )

  const roots = useMemo(() => buildBudgetTree(nodes), [nodes])
  const totals = useMemo(() => budgetTotals(roots, income), [roots, income])

  function run(fire: () => Promise<ActionResult<unknown>>, optimistic?: { key: string; value: number }) {
    startTransition(async () => {
      if (optimistic) override(optimistic)
      const result = await attempt(fire())
      setError(result.error ?? null)
    })
  }

  const handlers: LedgerHandlers = {
    onAddGroup: () => run(() => actions.addNode({ ownerId, parentId: null, ...NEW_GROUP })),
    onAddChild: (parentId) => {
      const isGroup = nodes.find((n) => n.id === parentId)?.parentId == null
      setCollapsed((prev) => ({ ...prev, [parentId]: false }))
      return run(() => actions.addNode({ ownerId, parentId, ...(isGroup ? NEW_CATEGORY : NEW_LINE_ITEM) }))
    },
    onRename: (id, label) => run(() => actions.renameNode({ id, label })),
    onDelete: (node) => setPendingDelete(node),
    onBudget: (id, budget) => run(() => actions.setNodeBudget({ id, ...month, budget }), { key: id, value: budget }),
    onContributed: (id, spent) =>
      run(() => actions.setContributed({ id, ...month, amount: spent }), { key: `spent:${id}`, value: spent }),
    onAnnualLimit: (id, annualLimit) =>
      run(() => actions.setAnnualLimit({ id, annualLimit }), { key: `limit:${id}`, value: annualLimit }),
    onRollover: (id, rollsOver) => run(() => actions.setRollover({ id, rollsOver })),
    onToggle: (id) => setCollapsed((prev) => ({ ...prev, [id]: !prev[id] })),
  }

  const viewed = members.find((m) => m.id === ownerId)
  const other = members.find((m) => m.id !== ownerId)
  const waiting = data.uncategorized.count + data.splitUndecided.count
  const atBudgetStart = budgetStart != null && monthOrdinal(month) <= monthOrdinal(budgetStart)

  const personOptions = members.map((m) => ({
    value: m.id,
    label: memberLabel(m) + (m.id === me.id ? ' (you)' : ''),
    icon: <MemberAvatar member={m} size={18} />,
  }))

  return (
    <Stack gap={3} sx={{ maxWidth: 1180, mx: 'auto' }}>
      <Row justify="between" gap={1.5} wrap>
        <Typography variant="pageTitle">Budget</Typography>
        <Row gap={1.25} wrap>
          {members.length > 1 && <Segmented value={shown.ownerId} onChange={(id) => go({ ownerId: id })} options={personOptions} />}
          <MonthStepper value={shown} onChange={go} min={budgetStart} />
          <IconButton
            size="small"
            onClick={(e) => setMenuAnchor(e.currentTarget)}
            title="More"
            sx={{
              width: 38,
              height: 38,
              color: 'text.secondary',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: radius.control,
            }}
          >
            <MoreHorizIcon sx={{ fontSize: icon.lg }} />
          </IconButton>
          <Menu anchorEl={menuAnchor} open={menuAnchor != null} onClose={() => setMenuAnchor(null)}>
            <MenuItem
              disabled={atBudgetStart}
              onClick={() => {
                setMenuAnchor(null)
                setConfirmCopy('lastMonth')
              }}
            >
              Copy from last month
            </MenuItem>
            {other && (
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null)
                  setConfirmCopy('partner')
                }}
              >
                Copy from {memberLabel(other)}
              </MenuItem>
            )}
          </Menu>
        </Row>
      </Row>

      {error && (
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <LoadingArea loading={loading}>
        <SummaryStrip totals={totals} sel={month} />
        {waiting > 0 && (
          <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
            {fmtMoney(data.uncategorized.total + data.splitUndecided.total)} in {waiting} charge{waiting === 1 ? '' : 's'}{' '}
            {waiting === 1 ? "isn't" : "aren't"} counted yet.{' '}
            <MuiLink component={Link} href={`/briefing?ownerId=${ownerId}`}>
              Review
            </MuiLink>
          </Typography>
        )}

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 344px' },
            gap: 3,
            alignItems: 'start',
          }}
        >
          <BudgetLedger roots={roots} totals={totals} collapsed={collapsed} handlers={handlers} />
          <Stack gap={3}>
            <BudgetedPanel totals={totals} />
            <IncomePanel
              income={income}
              total={totals.income}
              onAdd={() => run(() => actions.addIncome({ ownerId, ...NEW_INCOME, amount: 0 }))}
              onRename={(id, label) => run(() => actions.renameIncome({ id, label }))}
              onSetAmount={(id, amount) => run(() => actions.setIncomeAmount({ id, amount }), { key: id, value: amount })}
              onRemove={(id) => run(() => actions.removeIncome({ id }))}
            />
          </Stack>
        </Box>
      </LoadingArea>

      <DeleteNodeDialog
        node={pendingDelete}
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
              run(() => actions.copyBudgetFromLastMonth({ ownerId, ...month }))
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
              Their categories and this month&apos;s amounts replace{' '}
              {ownerId === me.id ? 'yours' : `${memberLabel(viewed ?? me)}'s`}. Categories that only exist
              here are deleted, and any transactions filed under them become unfiled. This cannot be undone.
            </Typography>
          </Box>
          <Row justify="end" gap={1.25} sx={{ px: space.dialogInset, pt: 2, pb: 2.5 }}>
            <Button variant="subtle" size="small" onClick={() => setConfirmCopy(null)}>
              Cancel
            </Button>
            <Button
              variant="contained"
              color="error"
              size="small"
              onClick={() => {
                setConfirmCopy(null)
                setCollapsed({})
                run(() => actions.copyBudgetFrom({ fromOwnerId: other.id, toOwnerId: ownerId, ...month }))
              }}
            >
              Copy budget
            </Button>
          </Row>
        </AppDialog>
      )}
    </Stack>
  )
}
