'use client'

import { useCallback, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import { Row, Segmented, Stack } from '@/components/ui'
import { setUpKey } from '@/lib/cardCatalog'
import { fmtNet } from '@/lib/format'
import { showDone } from '@/lib/notify'
import { radius, shadow } from '@/lib/tokens'
import { AccountList } from '../../(app)/accounts/AccountList'
import { totalOf } from '../../(app)/accounts/accounts'
import { PanelHead } from '../../(app)/accounts/PanelHead'
import { HouseholdProvider } from '../../(app)/HouseholdContext'
import { PageHeader } from '../../(app)/PageHeader'
import { PersonSwitch } from '../../(app)/PersonSwitch'
import { TabBar } from '../../(app)/TabBar'
import { TopNav } from '../../(app)/TopNav'
import { ByCard } from './ByCard'
import { ByDate } from './ByDate'
import { ByPurchase } from './ByPurchase'
import { ChooseCards } from './ChooseCards'
import { EVERYONE, itemsOf, nameOf, shortDollars, type SampleCard } from './model'
import { Picker } from './Picker'
import { ACCOUNTS, christina, EVERYDAY, jack, newCard, NOT_SET_UP, TODAY, USED_UP } from './sample'
import type { Acts } from './UseButton'

const VARIANTS = [
  { name: 'By date', View: ByDate },
  { name: 'By card', View: ByCard },
  { name: 'By purchase', View: ByPurchase },
]
const NAMES = VARIANTS.map((v) => v.name)
const HASHES = NAMES.map((name) => `#${name.toLowerCase().replace(' ', '-')}`)

const SAMPLES = {
  everyday: { cards: EVERYDAY, unnamed: [] },
  setup: { cards: [], unnamed: NOT_SET_UP },
  used: { cards: USED_UP, unnamed: [] },
}
type Sample = keyof typeof SAMPLES

const household = { me: jack, partner: christina, members: [jack, christina], budgetStart: null, waitingCount: 4, banks: [], syncing: false }

export function CardsProto() {
  const [variant, setVariant] = useState(() => (typeof window === 'undefined' ? 0 : Math.max(0, HASHES.indexOf(window.location.hash))))
  const [page, setPage] = useState('cards')
  const [view, setView] = useState(EVERYONE)
  const [sample, setSample] = useState<Sample>('everyday')
  const [cards, setCards] = useState<SampleCard[]>(EVERYDAY)
  const [unnamed, setUnnamed] = useState(SAMPLES.everyday.unnamed as typeof NOT_SET_UP)
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))

  const pick = useCallback((i: number) => {
    setVariant(i)
    window.history.replaceState(null, '', HASHES[i])
  }, [])

  const change = (cardId: string, edit: (card: SampleCard) => Partial<SampleCard>) =>
    setCards((now) => now.map((c) => (c.id === cardId ? { ...c, ...edit(c) } : c)))

  const acts: Acts = {
    spend: (item, amount) => {
      const use = { id: crypto.randomUUID(), perkKey: item.perk.key, amount, day: TODAY, viaAgent: false }
      change(item.card.id, (c) => ({ uses: [...c.uses, use] }))
      showDone(`Used ${amount > 0 ? `${shortDollars(amount)} of ` : ''}${nameOf(item)}.`, () =>
        change(item.card.id, (c) => ({ uses: c.uses.filter((u) => u.id !== use.id) }))
      )
    },
    turnOn: (item, day) => {
      const key = setUpKey(item.perk)
      change(item.card.id, (c) => ({ enrolled: { ...c.enrolled, [key]: day } }))
      showDone(`${nameOf(item)} is on.`, () =>
        change(item.card.id, (c) => ({ enrolled: Object.fromEntries(Object.entries(c.enrolled).filter(([k]) => k !== key)) }))
      )
    },
    undo: (item, useId) => change(item.card.id, (c) => ({ uses: c.uses.filter((u) => u.id !== useId) })),
    setOpened: (cardId, day) => change(cardId, () => ({ openedOn: day })),
  }

  function show(next: Sample) {
    setSample(next)
    setCards(SAMPLES[next].cards)
    setUnnamed(SAMPLES[next].unnamed)
  }

  const shown = cards.filter((c) => view === EVERYONE || c.ownerId === view)
  const items = itemsOf(cards).filter((i) => view === EVERYONE || i.card.ownerId === view)
  const View = VARIANTS[variant]!.View

  return (
    <HouseholdProvider value={household}>
      <Box sx={{ minHeight: '100dvh', pb: 'var(--tab-bar-height)', bgcolor: 'background.default' }}>
        <TopNav width={1080} />
        <Box component="main" sx={{ px: { xs: 2, sm: 3 }, pt: { xs: 1, sm: 2.5 }, pb: 8, '& h1': { typography: { xs: 'title', sm: 'pageTitle' } } }}>
          <Stack gap={3} sx={{ maxWidth: 1080, mx: 'auto' }}>
            <PageHeader
              heading={
                <Row gap={2}>
                  <Typography variant="pageTitle">Accounts</Typography>
                  <Segmented value={page} onChange={setPage} options={[{ value: 'balances', label: 'Balances' }, { value: 'cards', label: 'Cards' }]} />
                </Row>
              }
              people={<PersonSwitch everyone={EVERYONE} value={view} onChange={setView} />}
            />
            {page === 'balances' ? (
              <Balances view={view} />
            ) : (
              <>
                {unnamed.length > 0 && (
                  <ChooseCards
                    key={sample}
                    accounts={unnamed}
                    started={cards.length > 0}
                    onSave={(picks) => {
                      setCards([...cards, ...unnamed.filter((a) => picks[a.id]).map((a) => newCard(picks[a.id]!, a.ownerId, a.id))])
                      setUnnamed(unnamed.filter((a) => !picks[a.id]))
                    }}
                  />
                )}
                {cards.length > 0 && <View key={`${variant}-${sample}`} cards={shown} items={items} view={view} acts={acts} />}
              </>
            )}
            <Row gap={1.5} wrap sx={{ pt: 2, typography: 'label', color: 'text.secondary' }}>
              Made-up balances and uses, set on December 25. Show it
              <Segmented
                value={sample}
                onChange={(v) => show(v as Sample)}
                options={[{ value: 'everyday', label: 'In use' }, { value: 'setup', label: 'First visit' }, { value: 'used', label: 'All used' }]}
              />
            </Row>
          </Stack>
        </Box>
        <TabBar />
      </Box>
      <Box sx={{ whiteSpace: 'nowrap' }}>
        <Picker names={NAMES} current={variant} onPick={pick} top={isPhone} />
      </Box>
    </HouseholdProvider>
  )
}

function Balances({ view }: { view: string }) {
  const [selected, setSelected] = useState<string>()
  const accounts = ACCOUNTS.filter((a) => view === EVERYONE || a.ownerId === view || a.ownerId === null)
  return (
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
      <AccountList accounts={accounts} selectedId={selected} onSelect={setSelected} />
      <Box sx={{ borderLeft: { md: '1px solid' }, borderColor: { md: 'divider' } }}>
        <PanelHead label="Net worth" value={fmtNet(totalOf(accounts))}>After what you owe</PanelHead>
      </Box>
    </Box>
  )
}
