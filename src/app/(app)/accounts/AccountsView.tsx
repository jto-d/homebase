'use client'

import { useOptimistic, useState, useTransition } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Collapse from '@mui/material/Collapse'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/AddOutlined'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import { MemberAvatar, type Member } from '@/components/MemberAvatar'
import { LinkBankDialog } from '@/components/LinkBankDialog'
import { CatGlyph, Chevron, EditableLabel, EditableMoney, ExitList, Eyebrow, ListRow, Row, Stack, Stat, SurfaceCard } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { sumMoney } from '@/lib/budget'
import { fmtDollars, fmtMoney, fmtNet, whenUpdated } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { clearError, showDone, showError } from '@/lib/notify'
import { HOVER, tabularNums, truncate } from '@/lib/sx'
import { icon as iconSize } from '@/lib/tokens'
import { useHeld } from '@/lib/useHeld'
import type { Account } from '@/server/accounts'
import type { ActionResult } from '@/server/action'
import { BankStatus } from '../BankStatus'
import { useHousehold } from '../HouseholdContext'
import { focusRing } from '../navItems'
import { PageHeader } from '../PageHeader'
import { PersonSwitch } from '../PersonSwitch'
import {
  addManualAccount,
  createInvestmentLinkToken,
  deleteManualAccount,
  linkInvestmentAccount,
  renameAccount,
  setManualBalance,
} from './actions'
import { AddAccountDialog } from './AddAccountDialog'
import { DeleteAccountDialog } from './DeleteAccountDialog'

const HOUSEHOLD = 'household'

type Edit = { id: string; balance: number } | { id: string; deleted: true }

function applyEdit(accounts: Account[], edit: Edit): Account[] {
  if ('deleted' in edit) return accounts.filter((a) => a.id !== edit.id)
  const typedAt = new Date().toISOString()
  return accounts.map((a) => (a.id === edit.id ? { ...a, balance: edit.balance, typedAt } : a))
}

export function AccountsView({ accounts: saved }: { accounts: Account[] }) {
  const { me, partner, members, banks } = useHousehold()
  const [all, showEdit] = useOptimistic(saved, applyEdit)
  const [, startTransition] = useTransition()
  const [adding, setAdding] = useState<'account' | 'bank' | null>(null)
  const [deleting, setDeleting] = useState<Account | null>(null)
  const [choosing, doneChoosing] = useHeld(adding === 'account' || null)
  const [toDelete, doneDeleting] = useHeld(deleting)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [closed, setClosed] = useState<Record<string, boolean>>({})
  const [view, setView] = useState(HOUSEHOLD)
  const [nicknames, setNicknames] = useState<Record<string, string>>({})

  async function send<T>(sent: Promise<ActionResult<T>>): Promise<ActionResult<T>> {
    const result = await attempt(sent)
    if (result.error) showError(result.error)
    else clearError()
    return result
  }

  async function onRename(id: string, name: string) {
    setNicknames((p) => ({ ...p, [id]: name }))
    const { error } = await send(renameAccount({ id, name }))
    if (error == null) return
    setNicknames((p) => {
      const next = { ...p }
      delete next[id]
      return next
    })
  }

  function save(edit: Edit, fire: () => Promise<ActionResult<unknown>>) {
    startTransition(async () => {
      showEdit(edit)
      await send(fire())
    })
  }

  const onBalance = (a: Account, amount: number) =>
    save({ id: a.id, balance: a.kind === 'credit' ? 0 - amount : amount }, () => setManualBalance({ id: a.id, amount }))

  async function onAdd(input: Parameters<typeof addManualAccount>[0]): Promise<string | null> {
    const { error } = await attempt(addManualAccount(input))
    if (error != null) return error
    setAdding(null)
    if (view !== HOUSEHOLD && input.ownerId !== null && input.ownerId !== view) setView(HOUSEHOLD)
    showDone(`Added ${input.name.trim()}.`)
    return null
  }

  const accounts = view === HOUSEHOLD ? all : all.filter((a) => a.ownerId === view || a.ownerId === null)
  const cash = accounts.filter((a) => a.kind === 'cash')
  const investments = accounts.filter((a) => a.kind === 'investment')
  const credit = accounts.filter((a) => a.kind === 'credit')
  const total = sumMoney(accounts, (a) => a.balance)

  const loading = all.length === 0 && banks.length > 0

  function subLine(a: Account): string {
    const parts = [
      a.institutionName,
      a.subtype ? capitalize(a.subtype) : null,
      a.mask ? `••${a.mask}` : null,
      a.typedAt && whenUpdated(a.typedAt),
    ]
    return parts.filter(Boolean).join(' · ')
  }

  function ownerFor(a: Account) {
    return a.ownerId ? members.find((m) => m.id === a.ownerId) : null
  }

  function renderGroup(label: string, icon: string, tone: 'neutral' | 'accent', items: Account[]) {
    if (items.length === 0) return null
    const groupTotal = sumMoney(items, (a) => a.balance)
    const collapsed = !!closed[label]
    return (
      <Box key={label}>
        <Row
          component="button"
          aria-expanded={!collapsed}
          gap={1.25}
          onClick={() => setClosed((p) => ({ ...p, [label]: !p[label] }))}
          sx={{
            width: '100%',
            px: 2.5,
            py: 1.5,
            border: 0,
            borderBottom: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.sunken',
            color: 'text.secondary',
            fontFamily: 'inherit',
            textAlign: 'start',
            cursor: 'pointer',
            [HOVER]: { '&:hover': { bgcolor: 'hover.control' } },
            '&:active': { bgcolor: 'hover.control' },
            ...focusRing,
          }}
        >
          <Chevron open={!collapsed} />
          <CatGlyph icon={icon} tone={tone} size={26} />
          <Eyebrow sx={{ flex: 1 }}>
            {label} {items.length}
          </Eyebrow>
          <Typography variant="bodyStrong" sx={{ color: 'text.primary', ...tabularNums }}>
            {fmtNet(groupTotal)}
          </Typography>
        </Row>
        <Collapse in={!collapsed}>
          <ExitList>
            {items.map((a, i) => (
              <AccountRow
                key={a.id}
                account={a}
                owner={ownerFor(a)}
                name={nicknames[a.id] ?? a.name}
                subLine={subLine(a)}
                last={i === items.length - 1}
                expanded={!!expanded[a.id]}
                onToggle={() => setExpanded((p) => ({ ...p, [a.id]: !p[a.id] }))}
                onRename={(name) => onRename(a.id, name)}
                onBalance={(amount) => onBalance(a, amount)}
                onDelete={() => setDeleting(a)}
              />
            ))}
          </ExitList>
        </Collapse>
      </Box>
    )
  }

  return (
    <Stack gap={3}>
      <PageHeader
        heading={<Stat size="xl" label="Net worth" value={loading ? '—' : fmtNet(total)} />}
        people={partner && <PersonSwitch everyone={HOUSEHOLD} value={view} onChange={setView} />}
        add={{ label: 'Add account', onClick: () => setAdding('account') }}
      />

      <BankStatus />

      {loading ? (
        <Typography variant="paragraph" sx={{ py: 8, textAlign: 'center', color: 'text.secondary' }}>
          Balances show here once your bank sends them.
        </Typography>
      ) : all.length === 0 ? (
        <Stack align="center" gap={1.5} sx={{ py: 8, textAlign: 'center' }}>
          <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>No accounts yet.</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAdding('account')}>
            Add account
          </Button>
        </Stack>
      ) : accounts.length === 0 ? (
        <Stack align="center" gap={1.5} sx={{ py: 8, textAlign: 'center' }}>
          <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
            No accounts for {view === me.id ? memberLabel(me) : partner ? memberLabel(partner) : ''}.
          </Typography>
        </Stack>
      ) : (
        <SurfaceCard>
          <ExitList key={view}>
            {renderGroup('Cash', 'wallet', 'neutral', cash)}
            {renderGroup('Investments', 'trendingUp', 'accent', investments)}
            {renderGroup('Credit cards', 'creditCard', 'neutral', credit)}
          </ExitList>
          <Row justify="between" align="center" sx={{ px: 2.5, py: 1.75, bgcolor: 'background.sunken', borderTop: '1px solid', borderColor: 'divider' }}>
            <Eyebrow>Net worth</Eyebrow>
            <Typography variant="bodyStrong" sx={tabularNums}>{fmtNet(total)}</Typography>
          </Row>
        </SurfaceCard>
      )}

      {choosing && (
        <AddAccountDialog
          open={adding === 'account'}
          onExited={doneChoosing}
          onClose={() => setAdding(null)}
          onConnect={() => setAdding('bank')}
          onAdd={onAdd}
          members={members}
          meId={me.id}
          netWorth={sumMoney(all, (a) => a.balance)}
        />
      )}
      {toDelete && (
        <DeleteAccountDialog
          open={deleting != null}
          onExited={doneDeleting}
          account={toDelete}
          onClose={() => setDeleting(null)}
          onConfirm={() => {
            const { id } = toDelete
            setDeleting(null)
            save({ id, deleted: true }, () => deleteManualAccount({ id }))
          }}
        />
      )}
      <LinkBankDialog
        open={adding === 'bank'}
        onClose={() => setAdding(null)}
        members={members}
        meId={me.id}
        title="Connect a bank"
        subtitle="Only balances and holdings are loaded, not transactions."
        createLinkToken={async () => (await send(createInvestmentLinkToken({}))).data ?? null}
        onLinked={async (input) => (await send(linkInvestmentAccount(input))).error == null}
      />
    </Stack>
  )
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function AccountRow({
  account,
  owner,
  name,
  subLine,
  last,
  expanded,
  onToggle,
  onRename,
  onBalance,
  onDelete,
}: {
  account: Account
  owner: Member | null | undefined
  name: string
  subLine: string
  last: boolean
  expanded: boolean
  onToggle: () => void
  onRename: (name: string) => void
  onBalance: (amount: number) => void
  onDelete: () => void
}) {
  const isInvestment = account.kind === 'investment'
  const isTyped = account.typedAt != null
  const opens = isInvestment && !isTyped
  return (
    <Box>
      <ListRow gap={1.5} last={last && !expanded} hover={opens} onClick={opens ? onToggle : undefined}>
        {owner ? <MemberAvatar member={owner} size={32} /> : <CatGlyph icon="wallet" tone="neutral" size={32} />}
        <Stack sx={{ flex: 1, minWidth: 0 }}>
          <Box onClick={(e) => e.stopPropagation()} sx={{ alignSelf: 'flex-start', maxWidth: '100%' }}>
            <EditableLabel value={name} onChange={onRename} size={14} weight={600} />
          </Box>
          <Typography variant="label" noWrap sx={{ color: 'text.secondary', ...truncate }}>
            {subLine}
          </Typography>
        </Stack>
        {isTyped ? (
          <TypedBalance account={account} name={name} onBalance={onBalance} onDelete={onDelete} />
        ) : (
          <Typography variant="bodyStrong" sx={tabularNums}>
            {isInvestment ? fmtDollars(account.balance) : fmtMoney(account.balance)}
          </Typography>
        )}
        {opens && (
          <IconButton size="small" aria-expanded={expanded} aria-label={`Holdings in ${name}`} sx={{ mr: -0.5 }}>
            <Chevron open={expanded} />
          </IconButton>
        )}
      </ListRow>
      {opens && (
        <Collapse in={expanded}>
          <Box sx={{ px: 2.5, pb: 2, pl: 8, bgcolor: 'background.sunken', borderBottom: last ? 'none' : '1px solid', borderColor: 'divider' }}>
            {account.holdings.length === 0 ? (
              <Typography variant="label" sx={{ color: 'text.secondary', display: 'block', pt: 1.5 }}>
                Holdings aren&rsquo;t available for this account — tracked by balance only.
              </Typography>
            ) : (
              account.holdings.map((h, i) => (
                <Row key={i} justify="between" gap={1.5} sx={{ py: 1, borderBottom: i === account.holdings.length - 1 ? 'none' : '1px solid', borderColor: 'divider' }}>
                  <Row gap={1} sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="bodyStrong" sx={tabularNums}>
                      {h.ticker}
                    </Typography>
                    <Typography variant="label" noWrap sx={{ color: 'text.secondary', ...truncate }}>
                      {h.name}
                    </Typography>
                  </Row>
                  {h.detail && (
                    <Typography variant="label" sx={{ color: 'text.secondary', flex: 'none', ...tabularNums }}>
                      {h.detail}
                    </Typography>
                  )}
                  <Typography variant="bodyStrong" sx={{ width: 90, textAlign: 'right', flex: 'none', ...tabularNums }}>
                    {fmtDollars(h.value)}
                  </Typography>
                </Row>
              ))
            )}
          </Box>
        </Collapse>
      )}
    </Box>
  )
}

function TypedBalance({
  account,
  name,
  onBalance,
  onDelete,
}: {
  account: Account
  name: string
  onBalance: (amount: number) => void
  onDelete: () => void
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const amount = Math.abs(account.balance)
  const owes = account.balance < 0

  function choose(run: () => void) {
    setAnchor(null)
    run()
  }

  return (
    <>
      <Row sx={{ mr: -1 }}>
        {owes && (
          <Typography variant="bodyStrong" component="span" sx={{ mr: -1 }}>
            -
          </Typography>
        )}
        <EditableMoney
          label={`${name}, ${account.kind === 'credit' ? 'amount owed' : 'balance'}`}
          value={amount}
          precise={account.kind !== 'investment'}
          weight={600}
          onChange={onBalance}
        />
      </Row>
      <Box sx={{ width: iconSize.lg, display: 'grid', placeItems: 'center', flex: 'none' }}>
        <IconButton
          aria-label={`More for ${name}`}
          aria-haspopup="menu"
          aria-expanded={anchor != null}
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={{ width: 40, height: 40, mx: -1.5, color: 'text.secondary' }}
        >
          <MoreHorizIcon sx={{ fontSize: iconSize.lg }} />
        </IconButton>
      </Box>
      <Menu
        anchorEl={anchor}
        open={anchor != null}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem onClick={() => choose(() => onBalance(amount))}>Balance hasn’t changed</MenuItem>
        <MenuItem onClick={() => choose(onDelete)} sx={{ color: 'error.main' }}>
          Delete account
        </MenuItem>
      </Menu>
    </>
  )
}
