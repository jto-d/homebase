'use client'

import { useState, useSyncExternalStore } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import { AccountDetails } from '@/app/(app)/accounts/AccountDetails'
import { AccountList } from '@/app/(app)/accounts/AccountList'
import type { LinkedCard } from '@/app/(app)/accounts/CardSection'
import { Banks, NetWorth, Owners } from '@/app/(app)/accounts/Overview'
import { PanelHead } from '@/app/(app)/accounts/PanelHead'
import { DetailsSheet } from '@/app/(app)/DetailsSheet'
import { HouseholdProvider } from '@/app/(app)/HouseholdContext'
import { PageHeader } from '@/app/(app)/PageHeader'
import { PersonSwitch } from '@/app/(app)/PersonSwitch'
import { TabBar } from '@/app/(app)/TabBar'
import { TopNav } from '@/app/(app)/TopNav'
import { Stack } from '@/components/ui'
import type { CatalogPerk } from '@/lib/cardCatalog'
import { fmtMoney } from '@/lib/format'
import { showDone } from '@/lib/notify'
import { radius, shadow } from '@/lib/tokens'
import { ByDate } from './ByDate'
import { accounts as sample, alex, banks, DAY, sam, startingCards, type CardState } from './data'
import { fmtCredit, viewOf, type Credit, type Edits } from './model'
import { AccountSettings } from './parts'
import { Picker } from './Picker'
import { ShortList } from './ShortList'
import { Statement } from './Statement'

const NAMES = ['Today', 'Deadlines', 'Statement', 'Shortlist']
const noChanges = () => () => {}
const household = { me: alex, partner: sam, members: [alex, sam], budgetStart: null, waitingCount: 4, banks, syncing: false }

function readUrl() {
  const params = new URLSearchParams(location.search)
  const v = Number(params.get('v')) - 1
  return { v: NAMES[v] ? v : 0, card: params.get('card') ?? 'quest' }
}

function Screen() {
  const [start] = useState(readUrl)
  const [variant, setVariant] = useState(start.v)
  const [openId, setOpenId] = useState<string | null>(start.card)
  const [person, setPerson] = useState('household')
  const [names, setNames] = useState<Record<string, string>>({})
  const [cards, setCards] = useState(startingCards)
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))

  const all = sample.map((a) => ({ ...a, name: names[a.id] ?? a.name }))
  const accounts = all.filter((a) => person === 'household' || a.ownerId === person || a.ownerId === null)
  const open = accounts.find((a) => a.id === openId)
  const card = cards.find((c) => c.accountId === openId)
  const view = card && viewOf(card)
  const linked: LinkedCard | undefined = card && { ...card, id: card.accountId }

  function pick(v: number) {
    setVariant(v)
    const url = new URL(location.href)
    url.searchParams.set('v', String(v + 1))
    history.replaceState(null, '', url)
  }

  const edit = (change: (card: CardState) => CardState) =>
    setCards((now) => now.map((c) => (c.accountId === openId ? change(c) : c)))

  const edits: Edits = {
    onUse({ terms }: Credit, amount: number) {
      const id = crypto.randomUUID()
      edit((c) => ({ ...c, uses: [...c.uses, { id, perkKey: terms.key, day: DAY, amount }] }))
      showDone(amount ? `Used ${fmtCredit(amount)} of ${terms.name}.` : `Marked ${terms.name} used.`, () =>
        edit((c) => ({ ...c, uses: c.uses.filter((u) => u.id !== id) }))
      )
    },
    onSetUp({ key, name }: CatalogPerk, day: string) {
      edit((c) => ({ ...c, setUps: { ...c.setUps, [key]: day } }))
      showDone(`${name} is on.`, () => edit(({ setUps: { [key]: _, ...setUps }, ...c }) => ({ ...c, setUps })))
    },
    onOpened: (openedOn: string) => edit((c) => ({ ...c, openedOn })),
  }

  const cardEdits = {
    onChoose(design: string | null, ownerId: string) {
      setCards((now) => [
        ...now.filter((c) => c.accountId !== openId),
        ...(design && openId ? [{ accountId: openId, design, ownerId, openedOn: card?.openedOn ?? null, setUps: {}, uses: [] }] : []),
      ])
    },
    onOpened: (_: string, openedOn: string | null) => edit((c) => ({ ...c, openedOn })),
  }

  function details() {
    if (!open) return null
    const close = () => setOpenId(null)
    const onRename = (name: string) => setNames((now) => ({ ...now, [open.id]: name }))
    if (variant === 0 || open.kind !== 'credit') {
      return (
        <AccountDetails key={open.id} account={open} card={linked} onRename={onRename} onBalance={() => {}} onDelete={() => {}} onClose={close} {...cardEdits} />
      )
    }
    const head = (
      <PanelHead label={open.name} value={fmtMoney(open.balance)} onClose={close}>
        Updated today
      </PanelHead>
    )
    const settings = <AccountSettings account={open} card={linked} onRename={onRename} {...cardEdits} />
    if (variant === 3 && view) return <ShortList key={open.id} view={view} head={head} settings={settings} {...edits} />
    return (
      <Box key={`${variant}-${open.id}`}>
        {head}
        {view && variant === 1 && <ByDate view={view} {...edits} />}
        {view && variant === 2 && <Statement view={view} {...edits} />}
        {settings}
      </Box>
    )
  }

  const shown = details()
  const more = (
    <>
      {person === 'household' && <Owners accounts={all} />}
      <Banks />
    </>
  )

  return (
    <Box sx={{ minHeight: '100dvh', pb: 'var(--tab-bar-height)', bgcolor: 'background.default' }}>
      <TopNav width={1080} />
      <Box component="main" sx={{ px: { xs: 2, sm: 3 }, pt: { xs: 1, sm: 2.5 }, pb: 6 }}>
        <Stack gap={3} sx={{ maxWidth: 1080, mx: 'auto' }}>
          <PageHeader
            heading={<Typography variant="pageTitle">Accounts</Typography>}
            people={<PersonSwitch everyone="household" value={person} onChange={setPerson} />}
            add={{ label: 'Add account', onClick: () => showDone('Adding accounts is off in this preview.') }}
          />
          <Box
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
            {isPhone && <NetWorth accounts={accounts} />}
            <AccountList accounts={accounts} selectedId={open?.id} onSelect={(id) => setOpenId(id === openId ? null : id)} />
            {isPhone ? (
              <Box sx={{ minWidth: 0 }}>{more}</Box>
            ) : (
              <Box component="aside" aria-label="Account details" sx={{ minWidth: 0, borderLeft: '1px solid', borderColor: 'divider' }}>
                <Box sx={{ position: 'sticky', top: 60, maxHeight: 'calc(100dvh - 60px)', overflowY: 'auto' }}>
                  {shown ?? (
                    <>
                      <NetWorth accounts={accounts} />
                      {more}
                    </>
                  )}
                </Box>
              </Box>
            )}
          </Box>
        </Stack>
      </Box>
      <TabBar />
      <DetailsSheet label="Account details" onClose={() => setOpenId(null)}>
        {isPhone ? shown : null}
      </DetailsSheet>
      <Picker names={NAMES} current={variant} onPick={pick} />
    </Box>
  )
}

export function Harness() {
  const inBrowser = useSyncExternalStore(noChanges, () => true, () => false)
  if (!inBrowser) return null
  return (
    <HouseholdProvider value={household}>
      <Screen />
    </HouseholdProvider>
  )
}
