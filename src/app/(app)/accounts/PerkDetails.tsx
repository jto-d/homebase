import { useRef } from 'react'
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import { Row, Stack } from '@/components/ui'
import { today } from '@/lib/date'
import { fmtNearDay, fmtShortMoney } from '@/lib/format'
import { perkName, perkValue, perkWhen, type ListedPerk } from '@/lib/perkList'
import { tabularNums } from '@/lib/sx'
import { useHousehold } from '../HouseholdContext'
import { PanelSection } from '../PanelSection'
import { PayerAvatar } from '../transactions/PayerAvatar'
import { PanelHead } from './PanelHead'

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
  const { terms, status, uses, sameOn } = perk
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
        <Stack gap={1} sx={{ typography: 'body', color: 'text.secondary', textWrap: 'pretty', overflowWrap: 'anywhere' }}>
          {status.state === 'needsSetup' && terms.needs && <Box sx={{ color: 'text.primary' }}>{terms.needs}</Box>}
          <Box>{terms.how}</Box>
          <Link href={terms.source} target="_blank" rel="noreferrer" sx={{ alignSelf: 'flex-start', typography: 'label' }}>
            Terms, checked {fmtNearDay(terms.checkedOn)}
          </Link>
        </Stack>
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
          {uses.map(({ id, amount, day, viaAgent }, i) => (
            <Row key={id || i} gap={1} sx={{ minHeight: 32, typography: 'body', ...tabularNums }}>
              <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
                {amount > 0 ? fmtShortMoney(amount) : 'Used once'}
                <Box component="span" sx={{ color: 'text.secondary' }}>
                  , {fmtNearDay(day)}
                  {viaAgent && ', by your agent'}
                </Box>
              </Box>
              <Button variant="subtle" size="small" disabled={!id} onClick={() => undo(id)} sx={{ mr: -1.25 }}>
                Undo
              </Button>
            </Row>
          ))}
        </PanelSection>
      )}
    </Box>
  )
}
