import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import { Row, Stack } from '@/components/ui'
import { fmtNearDay, fmtShortMoney } from '@/lib/format'
import { perkName, type ListedPerk } from '@/lib/perkList'
import { tabularNums } from '@/lib/sx'
import type { Card } from '@/server/cards'
import { AskDate } from '../AskButton'

export function HowTo({ perk: { terms, status } }: { perk: ListedPerk }) {
  return (
    <Stack gap={1} sx={{ typography: 'body', color: 'text.secondary', textWrap: 'pretty', overflowWrap: 'anywhere' }}>
      {status.state === 'needsSetup' && terms.needs && <Box sx={{ color: 'text.primary' }}>{terms.needs}</Box>}
      <Box>{terms.how}</Box>
      <Link href={terms.source} target="_blank" rel="noreferrer" sx={{ alignSelf: 'flex-start', typography: 'label' }}>
        Terms, checked {fmtNearDay(terms.checkedOn)}
      </Link>
    </Stack>
  )
}

export function PerkUses({ perk, onUndo }: { perk: ListedPerk; onUndo: (useId: string) => void }) {
  return perk.uses.map(({ id, amount, day, viaAgent }, i) => (
    <Row key={id || i} gap={1} sx={{ minHeight: 32, typography: 'body', ...tabularNums }}>
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
        {amount > 0 ? fmtShortMoney(amount) : 'Used once'}
        <Box component="span" sx={{ color: 'text.secondary' }}>
          , {fmtNearDay(day)}
          {viaAgent && ', by your agent'}
        </Box>
      </Box>
      <Button
        variant="subtle"
        size="small"
        aria-label={`Undo, ${perkName(perk)}, ${fmtNearDay(day)}`}
        disabled={!id}
        onClick={() => onUndo(id)}
        sx={{ flex: 'none', minWidth: 0, px: 1, mr: -1 }}
      >
        Undo
      </Button>
    </Row>
  ))
}

export function AskOpened({ card, onOpened }: { card: Card; onOpened: (cardId: string, day: string) => void }) {
  return (
    <>
      <Box sx={{ flex: 1, textWrap: 'pretty' }}>These reset each year on the day {card.name} was opened.</Box>
      <AskDate
        text="Add date"
        about={`the day ${card.name} was opened`}
        question="When did you open this card?"
        onSave={(day) => onOpened(card.id, day)}
      />
    </>
  )
}
