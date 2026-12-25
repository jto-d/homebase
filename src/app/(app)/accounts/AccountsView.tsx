'use client'

import { useOptimistic, useState, useTransition } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import AddIcon from '@mui/icons-material/AddOutlined'
import { LinkBankDialog } from '@/components/LinkBankDialog'
import { Stack } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { today } from '@/lib/date'
import { firstName } from '@/lib/members'
import { DEFAULT_RANGE, type BalanceHistory } from '@/lib/netWorth'
import { clearError, showDone, showError } from '@/lib/notify'
import { radius, shadow } from '@/lib/tokens'
import { useHeld } from '@/lib/useHeld'
import type { Account } from '@/server/accounts'
import type { ActionResult } from '@/server/action'
import type { Cards } from '@/server/cards'
import { BankStatus } from '../BankStatus'
import { DetailsSheet } from '../DetailsSheet'
import { useHousehold } from '../HouseholdContext'
import { PageHeader } from '../PageHeader'
import { PersonSwitch } from '../PersonSwitch'
import { AccountDetails } from './AccountDetails'
import { AccountList, rowId } from './AccountList'
import { groupByKind, totalOf } from './accounts'
import {
  addManualAccount,
  chooseCard,
  createInvestmentLinkToken,
  deleteManualAccount,
  linkInvestmentAccount,
  renameAccount,
  setCardOpened,
  setManualBalance,
} from './actions'
import { AddAccountDialog } from './AddAccountDialog'
import type { LinkedCard } from './CardSection'
import { DeleteAccountDialog } from './DeleteAccountDialog'
import { NetWorth } from './Overview'

const HOUSEHOLD = 'household'

const focusRow = (id?: string) => id && document.getElementById(rowId(id))?.focus()

type Edit = { id: string; balance: number } | { id: string; deleted: true }

function applyEdit(accounts: Account[], edit: Edit): Account[] {
  if ('deleted' in edit) return accounts.filter((a) => a.id !== edit.id)
  const typedAt = new Date().toISOString()
  return accounts.map((a) => (a.id === edit.id ? { ...a, balance: edit.balance, typedAt } : a))
}

type CardEdit = Pick<LinkedCard, 'accountId'> & { card: LinkedCard | null }

function applyCardEdit(cards: LinkedCard[], { accountId, card }: CardEdit): LinkedCard[] {
  return [...cards.filter((c) => c.accountId !== accountId), ...(card ? [card] : [])]
}

export function AccountsView({
  accounts: saved,
  cards,
  history,
}: {
  accounts: Account[]
  cards: Record<string, Cards>
  history: BalanceHistory
}) {
  const { me, partner, members, banks } = useHousehold()
  const [edited, showEdit] = useOptimistic(saved, applyEdit)
  const { cards: savedCards } = cards[today()] ?? Object.values(cards).at(-1)!
  const [linkedCards, showCardEdit] = useOptimistic<LinkedCard[], CardEdit>(savedCards, applyCardEdit)
  const [, startTransition] = useTransition()
  const [adding, setAdding] = useState<'account' | 'bank' | null>(null)
  const [deleting, setDeleting] = useState<Account | null>(null)
  const [choosing, doneChoosing] = useHeld(adding === 'account' || null)
  const [toDelete, doneDeleting] = useHeld(deleting)
  const [openId, setOpenId] = useState<string | null>(null)
  const [view, setView] = useState(HOUSEHOLD)
  const [range, setRange] = useState<string>(DEFAULT_RANGE)
  const [nicknames, setNicknames] = useState<Record<string, string>>({})
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))

  const all = edited.map((a) => ({ ...a, name: nicknames[a.id] ?? a.name }))
  const inView = (a: { ownerId: string | null }) => view === HOUSEHOLD || a.ownerId === view || a.ownerId === null
  const accounts = all.filter(inView)
  const listed = groupByKind(accounts).flatMap((g) => g.items)
  const open = listed.find((a) => a.id === openId)
  const loading = all.length === 0 && banks.length > 0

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

  function save(show: () => void, fire: () => Promise<ActionResult<unknown>>) {
    startTransition(async () => {
      show()
      await send(fire())
    })
  }

  const onBalance = (a: Account, amount: number) =>
    save(
      () => showEdit({ id: a.id, balance: a.kind === 'credit' ? 0 - amount : amount }),
      () => setManualBalance({ id: a.id, amount })
    )

  function onChooseCard(accountId: string, design: string | null, ownerId: string) {
    const current = linkedCards.find((c) => c.accountId === accountId)
    const id = current?.design === design ? current.id : null
    const card = design === null ? null : { id, accountId, design, ownerId, openedOn: current?.openedOn ?? null }
    save(
      () => showCardEdit({ accountId, card }),
      () => chooseCard({ accountId, design, ownerId })
    )
  }

  function onCardOpened(cardId: string, day: string | null) {
    const card = linkedCards.find((c) => c.id === cardId)
    if (!card) return
    save(
      () => showCardEdit({ accountId: card.accountId, card: { ...card, openedOn: day } }),
      () => setCardOpened({ cardId, day })
    )
  }

  async function onAdd(input: Parameters<typeof addManualAccount>[0]): Promise<string | null> {
    const { error } = await attempt(addManualAccount(input))
    if (error != null) return error
    setAdding(null)
    if (view !== HOUSEHOLD && input.ownerId !== null && input.ownerId !== view) setView(HOUSEHOLD)
    showDone(`Added ${input.name.trim()}.`)
    return null
  }

  function remove({ id }: Account) {
    const at = listed.findIndex((a) => a.id === id)
    const neighbor = (listed[at + 1] ?? listed[at - 1])?.id
    setDeleting(null)
    setOpenId(null)
    save(() => showEdit({ id, deleted: true }), () => deleteManualAccount({ id }))
    setTimeout(() => focusRow(neighbor))
  }

  function close() {
    focusRow(open?.id)
    setOpenId(null)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    if (e.defaultPrevented) return
    if (e.key === 'Escape' && open) return close()
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const at = listed.findIndex((a) => rowId(a.id) === document.activeElement?.id)
    const next = at < 0 ? undefined : listed[at + (e.key === 'ArrowDown' ? 1 : -1)]
    if (!next) return
    e.preventDefault()
    focusRow(next.id)
    if (open) setOpenId(next.id)
  }

  const details = open ? (
    <AccountDetails
      key={open.id}
      account={open}
      onRename={(name) => onRename(open.id, name)}
      onBalance={(amount) => onBalance(open, amount)}
      onDelete={() => setDeleting(open)}
      card={linkedCards.find((c) => c.accountId === open.id)}
      onChoose={(design, ownerId) => onChooseCard(open.id, design, ownerId)}
      onOpened={onCardOpened}
      onClose={close}
      history={history}
      range={range}
      onRange={setRange}
    />
  ) : null
  const netWorth = (
    <NetWorth key={view} accounts={accounts} history={{ ...history, accounts: history.accounts.filter(inView) }} range={range} onRange={setRange} />
  )

  return (
    <Stack gap={3}>
      <PageHeader
        heading={<Typography variant="pageTitle">Accounts</Typography>}
        people={partner && <PersonSwitch everyone={HOUSEHOLD} value={view} onChange={setView} />}
        add={{ label: 'Add account', onClick: () => setAdding('account') }}
      />

      {accounts.length === 0 && <BankStatus />}

      {loading ? (
        <Typography variant="paragraph" sx={{ py: 3, color: 'text.secondary' }}>
          Balances show here once your bank sends them.
        </Typography>
      ) : all.length === 0 ? (
        <Stack align="start" gap={2} sx={{ py: 3 }}>
          <Typography variant="panelTitle" component="h2">No accounts yet</Typography>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={() => setAdding('account')}>
            Add account
          </Button>
        </Stack>
      ) : accounts.length === 0 ? (
        <Typography variant="paragraph" sx={{ py: 3, color: 'text.secondary' }}>
          {view === me.id || !partner ? 'You have' : `${firstName(partner)} has`} no accounts yet.
        </Typography>
      ) : (
        <Box
          onKeyDown={onKeyDown}
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 336px' },
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: radius.card,
            boxShadow: shadow.raised,
            overflow: 'clip',
          }}
        >
          {isPhone && (
            <Box sx={{ minWidth: 0, borderBottom: '1px solid', borderColor: 'divider' }}>{netWorth}</Box>
          )}
          <AccountList accounts={accounts} selectedId={open?.id} onSelect={(id) => setOpenId(id === openId ? null : id)} />
          {!isPhone && (
            <Box
              component="aside"
              aria-label={open ? 'Account details' : 'Net worth'}
              sx={{ minWidth: 0, borderLeft: '1px solid', borderColor: 'divider' }}
            >
              <Box sx={{ position: 'sticky', top: 60, maxHeight: 'calc(100dvh - 60px)', overflowY: 'auto' }}>
                {details ?? netWorth}
              </Box>
            </Box>
          )}
        </Box>
      )}

      <DetailsSheet label="Account details" onClose={close}>
        {isPhone ? details : null}
      </DetailsSheet>

      {choosing && (
        <AddAccountDialog
          open={adding === 'account'}
          onExited={doneChoosing}
          onClose={() => setAdding(null)}
          onConnect={() => setAdding('bank')}
          onAdd={onAdd}
          members={members}
          meId={me.id}
          netWorth={totalOf(all)}
        />
      )}
      {toDelete && (
        <DeleteAccountDialog
          open={deleting != null}
          onExited={doneDeleting}
          account={toDelete}
          onClose={() => setDeleting(null)}
          onConfirm={() => remove(toDelete)}
        />
      )}
      <LinkBankDialog
        open={adding === 'bank'}
        onClose={() => setAdding(null)}
        members={members}
        meId={me.id}
        title="Connect a bank"
        subtitle="This loads balances and holdings, not charges."
        createLinkToken={async () => (await send(createInvestmentLinkToken({}))).data ?? null}
        onLinked={async (input) => (await send(linkInvestmentAccount(input))).error == null}
      />
    </Stack>
  )
}
