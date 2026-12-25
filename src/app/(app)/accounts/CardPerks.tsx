import { useRef, useState } from 'react'
import Box from '@mui/material/Box'
import Collapse from '@mui/material/Collapse'
import { Chevron, ExitList, Row, Stack } from '@/components/ui'
import { cardFee } from '@/lib/cardFees'
import { today } from '@/lib/date'
import { fmtNearDay, fmtShortMoney, plural } from '@/lib/format'
import { groupPerks, perkBack, perkLine, perkName, perksOf, perkValue, totalLeft, type ListedPerk } from '@/lib/perkList'
import { COARSE, tabularNums, TOUCH_SIZE } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import type { Card } from '@/server/cards'
import { AskDate } from '../AskButton'
import { focusRing } from '../navItems'
import { PanelSection } from '../PanelSection'
import { UseButton } from '../UseButton'
import { FeeLine } from './CardFees'
import { Expander } from './Expander'
import type { PerkEdits } from './perkEdits'
import { AskOpened, HowTo, PerkUses } from './PerkParts'
import { perkRowId } from './PerkRow'

function LeftPerk({ perk, onUndo, ...actions }: PerkEdits & { perk: ListedPerk }) {
  const [open, setOpen] = useState(false)
  const line = perkLine(perk, today())
  return (
    <Box id={perkRowId(perk.id)} sx={{ py: 0.5 }}>
      <Row gap={1}>
        <Box
          component="button"
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            flex: 1,
            minWidth: 0,
            minHeight: 40,
            [COARSE]: { minHeight: TOUCH_SIZE },
            ml: -0.5,
            p: 0,
            border: 0,
            borderRadius: radius.inner,
            bgcolor: 'transparent',
            color: 'text.secondary',
            fontFamily: 'inherit',
            textAlign: 'start',
            cursor: 'pointer',
            touchAction: 'manipulation',
            ...focusRing,
          }}
        >
          <Chevron open={open} />
          <Box component="span" sx={{ minWidth: 0 }}>
            <Box component="span" sx={{ display: 'block', typography: 'body', color: 'text.primary', textWrap: 'pretty' }}>
              {perkName(perk)}
            </Box>
            {line && (
              <Box component="span" sx={{ display: 'block', typography: 'label' }}>
                {line}
              </Box>
            )}
          </Box>
        </Box>
        <Box component="span" sx={{ flex: 'none', typography: 'body', ...tabularNums }}>
          {perkValue(perk)}
        </Box>
        <UseButton perk={perk} {...actions} />
      </Row>
      <Collapse in={open} unmountOnExit>
        <Stack gap={0.5} sx={{ pl: 2, pt: 0.5, pb: 1 }}>
          <HowTo perk={perk} />
          <PerkUses perk={perk} onUndo={onUndo} />
        </Stack>
      </Collapse>
    </Box>
  )
}

function DonePerk({ perk, onUndo, onTurnOn }: PerkEdits & { perk: ListedPerk }) {
  const { terms, setUpOn } = perk
  return (
    <Box sx={{ py: 0.5 }}>
      <Row justify="between" align="baseline" gap={2} sx={{ typography: 'body' }}>
        <Box component="span" sx={{ minWidth: 0, textWrap: 'pretty' }}>
          {perkName(perk)}
        </Box>
        <Box component="span" sx={{ flex: 'none', typography: 'label', color: 'text.secondary' }}>
          {perkBack(perk)}
        </Box>
      </Row>
      {terms.period === 'ONCE' && setUpOn && (
        <Row justify="between" gap={1} sx={{ minHeight: 32, typography: 'body', color: 'text.secondary' }}>
          On since {fmtNearDay(setUpOn)}
          <AskDate
            text="Change date"
            about={perkName(perk)}
            question="When did you turn it on?"
            saved={setUpOn}
            onSave={(day) => onTurnOn(perk, day)}
          />
        </Row>
      )}
      <PerkUses perk={perk} onUndo={onUndo} />
    </Box>
  )
}

export function CardPerks({
  card,
  cards,
  edits,
  onOpened,
}: {
  card: Card
  cards: Card[]
  edits: PerkEdits
  onOpened: (cardId: string, day: string) => void
}) {
  const panel = useRef<HTMLDivElement>(null)
  const fee = cardFee(card, today())
  const { left, done } = perksOf(card, cards)

  const focusPanel = () => panel.current?.focus({ preventScroll: true })
  const keepFocus = (perk: ListedPerk) =>
    setTimeout(() => document.getElementById(perkRowId(perk.id))?.closest('[inert]') && focusPanel())

  const actions: PerkEdits = {
    onUse(perk, amount) {
      edits.onUse(perk, amount)
      keepFocus(perk)
    },
    onTurnOn(perk, day) {
      edits.onTurnOn(perk, day)
      keepFocus(perk)
    },
    onUndo(useId) {
      focusPanel()
      edits.onUndo(useId)
    },
  }

  function saveOpened(cardId: string, day: string) {
    onOpened(cardId, day)
    setTimeout(focusPanel)
  }

  return (
    <Box ref={panel} tabIndex={-1} sx={{ outline: 'none' }}>
      <PanelSection title="Annual fee">
        {card.annualFee > 0 ? (
          <FeeLine {...fee} />
        ) : (
          <Box sx={{ typography: 'body' }}>No fee{fee.back > 0 && `, ${fmtShortMoney(fee.back)} back`}</Box>
        )}
      </PanelSection>
      {left.length + done.length === 0 && (
        <PanelSection title="Perks">
          <Box sx={{ typography: 'body', color: 'text.secondary' }}>Nothing to use on this card.</Box>
        </PanelSection>
      )}
      <ExitList grow>
        {groupPerks(left, today()).map(({ key, title, items, undated }, i) => (
          <Expander
            key={key}
            title={title}
            value={[plural(items.length, 'perk'), totalLeft(items) > 0 && fmtShortMoney(totalLeft(items))].filter(Boolean).join(', ')}
            startOpen={i === 0}
          >
            <Box sx={{ px: 2.5, pb: 2 }}>
              {undated.map(({ id }) => (
                <Row key={id} gap={1.5} sx={{ pb: 0.5, typography: 'label', color: 'text.secondary' }}>
                  <AskOpened card={card} onOpened={saveOpened} />
                </Row>
              ))}
              <ExitList grow>
                {items.map((perk) => (
                  <LeftPerk key={perk.id} perk={perk} {...actions} />
                ))}
              </ExitList>
            </Box>
          </Expander>
        ))}
        {done.length > 0 && (
          <Expander key="done" title="Used or already on" value={done.length}>
            <Box sx={{ px: 2.5, pb: 2 }}>
              <ExitList grow>
                {done.map((perk) => (
                  <DonePerk key={perk.id} perk={perk} {...actions} />
                ))}
              </ExitList>
            </Box>
          </Expander>
        )}
      </ExitList>
    </Box>
  )
}
