import { useRef } from 'react'
import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import { Row } from '@/components/ui'
import { today } from '@/lib/date'
import { isLeft, perkName, perkValue, perkWhen, type ListedPerk } from '@/lib/perkList'
import { useHousehold } from '../HouseholdContext'
import { PanelSection } from '../PanelSection'
import { PayerAvatar } from '../transactions/PayerAvatar'
import { PanelHead } from './PanelHead'
import { UseButton } from '../UseButton'
import type { PerkEdits } from './perkEdits'
import { HowTo, PerkUses } from './PerkParts'

export function PerkDetails({
  perk,
  edits,
  onOpenAccount,
  onClose,
}: {
  perk: ListedPerk
  edits: PerkEdits
  onOpenAccount: (accountId: string) => void
  onClose: () => void
}) {
  const { partner } = useHousehold()
  const { uses, sameOn } = perk
  const panel = useRef<HTMLDivElement>(null)

  const keepFocus = () => panel.current?.focus({ preventScroll: true })

  function use(used: ListedPerk, amount: number) {
    edits.onUse(used, amount)
    keepFocus()
  }
  function turnOn(turnedOn: ListedPerk, day: string) {
    edits.onTurnOn(turnedOn, day)
    keepFocus()
  }
  function undo(useId: string) {
    keepFocus()
    edits.onUndo(useId)
  }

  return (
    <Box ref={panel} tabIndex={-1} sx={{ outline: 'none' }}>
      <PanelHead label={perkName(perk)} value={perkValue(perk)} onClose={onClose}>
        {perkWhen(perk, today())}
      </PanelHead>
      {isLeft(perk) && (
        <Box sx={{ px: 2.5, pb: 2.5, mt: -0.5 }}>
          <UseButton perk={perk} outlined onUse={use} onTurnOn={turnOn} />
        </Box>
      )}
      <PanelSection title="How to use it">
        <HowTo perk={perk} />
      </PanelSection>
      <PanelSection title={sameOn.length > 1 ? 'Cards' : 'Card'}>
        {sameOn.map((card) => (
          <Row key={card.id} gap={1} sx={{ minHeight: 32, typography: 'body' }}>
            {partner && <PayerAvatar ownerId={card.ownerId} />}
            <Link
              component="button"
              type="button"
              underline="hover"
              onClick={() => onOpenAccount(card.accountId)}
              sx={{ typography: 'body', textAlign: 'start' }}
            >
              {card.name}
            </Link>
          </Row>
        ))}
      </PanelSection>
      {uses.length > 0 && (
        <PanelSection title="Used so far">
          <PerkUses perk={perk} onUndo={undo} />
        </PanelSection>
      )}
    </Box>
  )
}
