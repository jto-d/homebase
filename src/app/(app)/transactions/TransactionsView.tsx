'use client'

import { useMemo, useOptimistic, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Collapse from '@mui/material/Collapse'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/AddOutlined'
import SyncIcon from '@mui/icons-material/SyncOutlined'
import AccountBalanceIcon from '@mui/icons-material/AccountBalanceOutlined'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined'
import ExpandMoreIcon from '@mui/icons-material/ExpandMoreOutlined'
import { MonthStepper, type MonthSel } from '@/components/MonthStepper'
import { Eyebrow, ProgressBar, Segmented, Stack, SurfaceCard } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { memberLabel } from '@/lib/members'
import { brand } from '@/lib/theme'
import type { ActionResult } from '@/server/action'
import type { syncPlaidTransactions } from '@/server/plaid'
import type { Transaction, TransactionsMonth } from '@/server/transactions'
import { useHousehold } from '../HouseholdContext'
import { LoadingArea } from '../LoadingArea'
import { useUrlState } from '../useUrlState'
import { AddTransactionDialog } from './AddTransactionDialog'
import { LinkBankDialog } from '@/components/LinkBankDialog'
import { TransactionRow, type CategoryGroup } from './TransactionRow'
import { SplitShareDialog } from './SplitShareDialog'
import {
  createLinkToken,
  createTransaction,
  deleteTransaction,
  linkBank,
  setCategory,
  setShared,
  setSplitAmount,
  updateAmount,
} from './actions'

type Tab = 'all' | 'unfiled' | 'filed'

/** Group de-duplicated budget paths by their first segment, for the category menu. */
function groupPaths(paths: readonly string[]): CategoryGroup[] {
  const byGroup = new Map<string, string[]>()
  for (const path of paths) {
    const group = path.split(' › ')[0]!
    if (!byGroup.has(group)) byGroup.set(group, [])
    byGroup.get(group)!.push(path)
  }
  return Array.from(byGroup, ([group, paths]) => ({ group, paths }))
}

/** Stable, so memos keyed on it hold between edits. */
const NONE: Record<string, number> = {}

export function TransactionsView({ month, data }: { month: MonthSel; data: TransactionsMonth }) {
  const { leaves, transactions, hasLinkedBank } = data
  const router = useRouter()
  const { me, partner, members, budgetStart } = useHousehold()
  const { shown, go, loading } = useUrlState(month)
  const [tab, setTab] = useState<Tab>('all')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [splitFor, setSplitFor] = useState<Transaction | null>(null)
  const [closed, setClosed] = useState<Record<string, boolean>>({ Filed: true })
  const [, startTransition] = useTransition()
  /** Amounts typed but not yet saved. React drops them once the saved ones are on screen. */
  const [amountOverrides, overrideAmount] = useOptimistic(NONE, (prev, edit: Record<string, number>) => ({
    ...prev,
    ...edit,
  }))

  const pathById = useMemo(() => new Map(leaves.map((l) => [l.id, l.path])), [leaves])
  const ownerById = useMemo(() => new Map(leaves.map((l) => [l.id, l.ownerId])), [leaves])

  /** Whoever didn't pay — always "me and Christina", never the payer twice. */
  function counterpartyFor(txn: Transaction): typeof partner {
    if (!partner) return null
    const payerId = txn.ownerId ?? me.id
    return payerId === me.id ? partner : me
  }

  /** Sum of a transaction's splits that landed on the non-payer's tree. */
  function counterpartyAmount(txn: Transaction): number | null {
    if (txn.shared !== true) return null
    const payerId = txn.ownerId ?? me.id
    return txn.splits
      .filter((s) => ownerById.get(s.budgetId) !== payerId)
      .reduce((total, s) => total + s.amount, 0)
  }
  const categoryGroups = useMemo(
    () => groupPaths(Array.from(new Set(leaves.map((l) => l.path))).sort()),
    [leaves]
  )

  function isFiled(txn: Transaction): boolean {
    return txn.splits.length > 0 && (partner == null || txn.shared != null)
  }

  const unfiled = transactions.filter((t) => !isFiled(t))
  const filed = transactions.filter(isFiled)
  const total = transactions.length
  const filedPct = total === 0 ? 1 : filed.length / total

  /** Send a write and show its message if it fails. */
  async function send<T>(sent: Promise<ActionResult<T>>): Promise<ActionResult<T>> {
    const result = await attempt(sent)
    setError(result.error ?? null)
    return result
  }

  async function handleSync() {
    setSyncing(true)
    const { data: synced } = await send(
      fetch('/api/plaid/sync', { method: 'POST' }).then(
        (res): Promise<ActionResult<Awaited<ReturnType<typeof syncPlaidTransactions>>>> => res.json()
      )
    )
    setSyncing(false)
    if (!synced) return
    router.refresh()
    const { imported, updated, removed } = synced
    setInfo(
      imported || updated || removed
        ? `${imported} new, ${updated} updated, ${removed} removed`
        : 'Already up to date'
    )
  }

  function handleAmount(id: string, amount: number) {
    startTransition(async () => {
      overrideAmount({ [id]: amount })
      await send(updateAmount({ id, amount }))
    })
  }

  function payerLabel(txn: Transaction): string {
    if (!txn.ownerId) return 'Joint'
    return memberLabel(members.find((m) => m.id === txn.ownerId) ?? me)
  }

  function accountLabel(txn: Transaction): string | null {
    if (!txn.account) return null
    return txn.account.mask ? `${txn.account.name} •${txn.account.mask}` : txn.account.name
  }

  function renderGroup(title: string, tone: string, items: Transaction[]) {
    if (items.length === 0) return null
    const collapsed = !!closed[title]
    return (
      <Box key={title}>
        <Stack
          direction="row"
          align="center"
          gap={1}
          onClick={() => setClosed((p) => ({ ...p, [title]: !p[title] }))}
          sx={{
            px: 2.5,
            pt: 2,
            pb: collapsed ? 2 : 0.5,
            cursor: 'pointer',
            '&:hover': { bgcolor: 'grey.50' },
          }}
        >
          <ExpandMoreIcon
            sx={{
              fontSize: 16,
              color: 'text.secondary',
              transform: collapsed ? 'rotate(-90deg)' : 'none',
              transition: 'transform 0.18s ease',
            }}
          />
          <Eyebrow sx={{ color: tone, lineHeight: 1 }}>{title}</Eyebrow>
          <Box
            sx={{
              display: 'inline-grid',
              placeItems: 'center',
              minWidth: 20,
              height: 18,
              px: '6px',
              borderRadius: '999px',
              bgcolor: 'grey.100',
              color: 'text.secondary',
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            {items.length}
          </Box>
        </Stack>
        <Collapse in={!collapsed}>
          {items.map((txn, i) => (
            <TransactionRow
              key={txn.id}
              txn={{
                ...txn,
                amount: amountOverrides[txn.id] ?? txn.amount,
                originalAmount: txn.originalAmount ?? (amountOverrides[txn.id] != null ? txn.amount : null),
              }}
              payerLabel={payerLabel(txn)}
              accountLabel={accountLabel(txn)}
              counterparty={counterpartyFor(txn)}
              currentPath={txn.splits[0] ? (pathById.get(txn.splits[0].budgetId) ?? null) : null}
              counterpartyAmount={counterpartyAmount(txn)}
              categoryGroups={categoryGroups}
              onSetCategory={(path) => send(setCategory({ id: txn.id, path }))}
              onSetShared={(shared) => send(setShared({ id: txn.id, shared }))}
              onSetAmount={(amount) => handleAmount(txn.id, amount)}
              onOpenSplit={() => setSplitFor(txn)}
              onDelete={() => send(deleteTransaction({ id: txn.id }))}
              last={i === items.length - 1}
            />
          ))}
        </Collapse>
      </Box>
    )
  }

  return (
    <Stack gap={3} sx={{ maxWidth: 1040, mx: 'auto' }}>
      <Stack direction="row" align="center" justify="between">
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Transactions
        </Typography>
        <Stack direction="row" gap={1.5} align="center">
          <MonthStepper value={shown} onChange={go} min={budgetStart} />
          <Button
            variant="outlined"
            startIcon={<AccountBalanceIcon />}
            onClick={() => setLinkOpen(true)}
          >
            {hasLinkedBank ? 'Link another' : 'Link a bank'}
          </Button>
          {hasLinkedBank && (
            <Button
              variant="outlined"
              startIcon={syncing ? <CircularProgress size={16} /> : <SyncIcon />}
              disabled={syncing}
              onClick={handleSync}
            >
              Sync
            </Button>
          )}
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAddOpen(true)}>
            Add
          </Button>
        </Stack>
      </Stack>

      {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}
      {info && <Alert severity="success" onClose={() => setInfo(null)}>{info}</Alert>}

      <LoadingArea loading={loading}>
        <SurfaceCard>
          <Stack direction="row" align="center" justify="between" gap={2.5} sx={{ px: 2.5, py: 1.75, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'grey.50' }}>
            <Stack sx={{ minWidth: 220 }} gap={0.5}>
              <Stack direction="row" justify="between">
                <Eyebrow>Filed</Eyebrow>
                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                  {filed.length} of {total}
                </Typography>
              </Stack>
              <ProgressBar value={filedPct} color={brand.teal[600]} thin />
            </Stack>
            <Segmented
              value={tab}
              onChange={(v) => setTab(v as Tab)}
              options={[
                { value: 'all', label: `All ${total}` },
                { value: 'unfiled', label: `Unfiled ${unfiled.length}` },
                { value: 'filed', label: `Filed ${filed.length}` },
              ]}
            />
          </Stack>

          {tab !== 'filed' && renderGroup('Needs assignment', brand.amber[700], unfiled)}
          {tab !== 'unfiled' && renderGroup('Filed', 'text.secondary', filed)}

          {total > 0 && unfiled.length === 0 && tab !== 'filed' && (
            <Stack align="center" gap={1} sx={{ py: 6, px: 3, textAlign: 'center' }}>
              <Box sx={{ width: 44, height: 44, borderRadius: '999px', bgcolor: brand.accentSoft, display: 'grid', placeItems: 'center' }}>
                <CheckCircleOutlineIcon sx={{ color: brand.teal[700] }} />
              </Box>
              <Typography sx={{ fontWeight: 600 }}>Everything&rsquo;s filed</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                All {total} transactions are assigned to a budget{partner ? ', a split, or both' : ''}.
              </Typography>
            </Stack>
          )}

          {total === 0 && (
            <Typography variant="body2" sx={{ color: 'text.secondary', p: 3 }}>
              Nothing this month.
            </Typography>
          )}
        </SurfaceCard>
      </LoadingArea>

      <AddTransactionDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        members={members}
        meId={me.id}
        onSubmit={async (input) => (await send(createTransaction(input))).error == null}
      />

      {splitFor && counterpartyFor(splitFor) && (
        <SplitShareDialog
          open={splitFor != null}
          onClose={() => setSplitFor(null)}
          merchant={splitFor.merchant}
          amount={splitFor.amount}
          payer={members.find((m) => m.id === splitFor.ownerId) ?? me}
          counterparty={counterpartyFor(splitFor)!}
          initialCounterpartyAmount={counterpartyAmount(splitFor)}
          onSubmit={async (share) =>
            (await send(setSplitAmount({ id: splitFor.id, partnerAmount: share }))).error == null
          }
          onUnsplit={async () => (await send(setShared({ id: splitFor.id, shared: null }))).error == null}
        />
      )}

      <LinkBankDialog
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        members={members}
        meId={me.id}
        createLinkToken={async () => (await send(createLinkToken({}))).data ?? null}
        onLinked={async (input) => (await send(linkBank(input))).error == null}
      />
    </Stack>
  )
}
