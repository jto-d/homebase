import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import { ExitList, Row, Stack } from '@/components/ui'
import type { Member } from '@/components/MemberAvatar'
import { moveMonths, today } from '@/lib/date'
import { fmtNearDay, fmtShortMoney } from '@/lib/format'
import { firstName } from '@/lib/members'
import { showDone } from '@/lib/notify'
import { groupPerks, isLeft, listPerks, perkName, totalLeft, type ListedPerk, type PerkEdit } from '@/lib/perkList'
import { tabularNums } from '@/lib/sx'
import type { ActionResult } from '@/server/action'
import type { Card } from '@/server/cards'
import { AskDate } from '../AskButton'
import { DetailsSheet } from '../DetailsSheet'
import { useHousehold } from '../HouseholdContext'
import { PayerAvatar } from '../transactions/PayerAvatar'
import type { PerkActions } from '../UseButton'
import { markPerkUsed, setPerkSetUp, undoPerkUse } from './actions'
import { CardFees } from './CardFees'
import { PanelLayout } from './PanelLayout'
import { PerkDetails } from './PerkDetails'
import { ACTION_WIDTH, PerkRow, perkRowId } from './PerkRow'

function NothingToUse({ cards, perks, person }: { cards: Card[]; perks: ListedPerk[]; person: Member | undefined }) {
  const { me, partner, members } = useHousehold()
  const owners = members.filter((m) => perks.some((p) => p.card.ownerId === m.id))
  const user = owners.length === 1 ? owners[0]! : null
  const isMonthly = perks.some(({ terms }) => terms.period === 'MONTHLY')
  const whose = person && person.id !== me.id ? `${firstName(person)}’s` : person || !partner ? 'your' : 'these'

  return (
    <Stack gap={0.5} sx={{ px: 2.5, py: 3 }}>
      <Typography variant="panelTitle" component="h2">
        {cards.length === 0 ? 'No cards here yet' : perks.length === 0 ? 'No perks to keep track of' : 'Nothing left to use'}
      </Typography>
      <Typography variant="paragraph" sx={{ color: 'text.secondary', textWrap: 'pretty' }}>
        {cards.length === 0
          ? `Perks show up once ${whose} cards are connected and named.`
          : perks.length === 0
            ? `Homebase knows of none on ${whose} cards.`
            : `${user ? (user.id === me.id ? 'You’ve' : `${firstName(user)} has`) : 'You’ve both'} used every perk.`}
        {isMonthly && ` Monthly ones come back ${fmtNearDay(moveMonths(today(), 1, 1))}.`}
      </Typography>
    </Stack>
  )
}

export function PerksTab({
  cards,
  person,
  save,
  onEdit,
  onOpened,
  onOpenAccount,
}: {
  cards: Card[]
  person: Member | undefined
  save: <T>(show: () => void, fire: () => Promise<ActionResult<T>>, done?: (saved: T) => void) => void
  onEdit: (edit: PerkEdit) => void
  onOpened: (cardId: string, day: string) => void
  onOpenAccount: (accountId: string) => void
}) {
  const { me, partner } = useHousehold()
  const [openId, setOpenId] = useState<string | null>(null)
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))

  const isShown = (card: Card) => !person || card.ownerId === person.id
  const perks = listPerks(cards).filter(({ card }) => isShown(card))
  const left = perks.filter(isLeft)
  const groups = groupPerks(left, today())
  const listed = groups.flatMap((g) => g.items)
  const open = perks.find((p) => p.id === openId)

  const focusRow = (id?: string) => id && document.getElementById(perkRowId(id))?.focus({ preventScroll: true })

  function keepFocus(perk: ListedPerk) {
    const at = listed.findIndex((p) => p.id === perk.id)
    const neighbor = listed[at + 1] ?? listed[at - 1]
    setTimeout(() => document.getElementById(perkRowId(perk.id))?.closest('[inert]') && focusRow(neighbor?.id))
  }

  const undoUse = (useId: string) =>
    save(
      () => onEdit({ undone: useId }),
      () => undoPerkUse({ useId })
    )

  function onUse(perk: ListedPerk, amount: number) {
    const { card, terms } = perk
    const day = today()
    const use = { id: '', day, amount, description: null, viaAgent: false, createdByUserId: me.id }
    save(
      () => onEdit({ cardId: card.id, perkKey: terms.key, use }),
      () => markPerkUsed({ cardId: card.id, perkKey: terms.key, day, amount }),
      ({ useId }) => showDone(`${perkName(perk)}: ${amount > 0 ? fmtShortMoney(amount) : 'one'} used.`, () => undoUse(useId))
    )
    keepFocus(perk)
  }

  function turnOn({ card, terms }: ListedPerk, day: string | null, done?: () => void) {
    const perk = { cardId: card.id, perkKey: terms.key }
    save(
      () => onEdit({ ...perk, setUpOn: day }),
      () => setPerkSetUp({ ...perk, day }),
      done
    )
  }

  const actions: PerkActions = {
    onUse,
    onTurnOn(perk, day) {
      turnOn(perk, day, () => showDone(`${perkName(perk)} is on.`, () => turnOn(perk, null)))
      keepFocus(perk)
    },
  }

  function close() {
    focusRow(open?.id)
    setOpenId(null)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    if (e.key === 'Escape' && open && !e.defaultPrevented) close()
  }

  const details = open ? (
    <PerkDetails key={open.id} perk={open} onUndo={undoUse} onOpenAccount={onOpenAccount} onClose={close} />
  ) : null
  const fees = <CardFees cards={cards.filter(isShown)} person={person} />

  return (
    <PanelLayout onKeyDown={onKeyDown} label={open ? 'Perk details' : 'Fees'} panel={details ?? fees}>
      <Box sx={{ minWidth: 0 }}>
        {groups.length === 0 && <NothingToUse cards={cards.filter(isShown)} perks={perks} person={person} />}
        <ExitList key={person?.id} grow>
          {groups.map(({ key, title, items, undated }, i) => (
            <Box
              key={key}
              component="section"
              aria-label={title}
              sx={{ py: 1, borderTop: i > 0 ? '1px solid' : 'none', borderColor: 'divider' }}
            >
              <Row sx={{ minHeight: 40, pl: 2.5, pr: 1, typography: 'bodyStrong' }}>
                <Box component="h2" sx={{ flex: 1, m: 0, typography: 'bodyStrong' }}>
                  {title}
                </Box>
                {totalLeft(items) > 0 && (
                  <Box component="span" sx={tabularNums}>
                    {fmtShortMoney(totalLeft(items))}
                  </Box>
                )}
                <Box sx={{ width: ACTION_WIDTH, flex: 'none' }} />
              </Row>
              {undated.map((card) => (
                <Row key={card.id} gap={1} sx={{ minHeight: 40, px: 2.5, typography: 'body', color: 'text.secondary' }}>
                  {partner && (
                    <Box sx={{ width: 26, flex: 'none' }}>
                      <PayerAvatar ownerId={card.ownerId} />
                    </Box>
                  )}
                  <Box sx={{ flex: 1, textWrap: 'pretty' }}>These reset each year on the day {card.name} was opened.</Box>
                  <AskDate
                    text="Add date"
                    about={`the day ${card.name} was opened`}
                    question="When did you open this card?"
                    onSave={(day) => onOpened(card.id, day)}
                  />
                </Row>
              ))}
              <ExitList grow>
                {items.map((perk) => (
                  <PerkRow
                    key={perk.id}
                    perk={perk}
                    selected={perk.id === openId}
                    onSelect={() => setOpenId(perk.id === openId ? null : perk.id)}
                    {...actions}
                  />
                ))}
              </ExitList>
            </Box>
          ))}
        </ExitList>
      </Box>
      {isPhone && <Box sx={{ minWidth: 0, borderTop: '1px solid', borderColor: 'divider' }}>{fees}</Box>}
      <DetailsSheet label="Perk details" onClose={close}>
        {isPhone ? details : null}
      </DetailsSheet>
    </PanelLayout>
  )
}
