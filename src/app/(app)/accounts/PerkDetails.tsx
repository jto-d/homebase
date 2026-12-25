import { useRef } from 'react'
import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import { Row } from '@/components/ui'
import { today } from '@/lib/date'
import { perkName, perkValue, perkWhen, type ListedPerk } from '@/lib/perkList'
import { useHousehold } from '../HouseholdContext'
import { PanelSection } from '../PanelSection'
import { PayerAvatar } from '../transactions/PayerAvatar'
import { PanelHead } from './PanelHead'
import { HowTo, PerkUses } from './PerkParts'

export function PerkDetails({
  perk,
  onUndo,
  onOpenAccount,
  onClose,
}: {
  perk: ListedPerk
  onUndo: (useId: string) => void
  onOpenAccount: (accountId: string) => void
  onClose: () => void
}) {
  const { partner } = useHousehold()
  const { uses, sameOn } = perk
  const panel = useRef<HTMLDivElement>(null)

  function undo(useId: string) {
    panel.current?.focus({ preventScroll: true })
    onUndo(useId)
  }

  return (
    <Box ref={panel} tabIndex={-1} sx={{ outline: 'none' }}>
      <PanelHead label={perkName(perk)} value={perkValue(perk)} onClose={onClose}>
        {perkWhen(perk, today())}
      </PanelHead>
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
