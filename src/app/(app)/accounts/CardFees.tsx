import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { Row, Stack } from '@/components/ui'
import type { Member } from '@/components/MemberAvatar'
import { sumMoney } from '@/lib/budget'
import { cardFee, type CardFee } from '@/lib/cardFees'
import { today } from '@/lib/date'
import { clamp01, fmtDollars, fmtNearDay, fmtShortMoney } from '@/lib/format'
import { firstName } from '@/lib/members'
import { tabularNums, truncate } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import type { Card } from '@/server/cards'
import { useHousehold } from '../HouseholdContext'
import { PanelSection } from '../PanelSection'
import { PayerAvatar } from '../transactions/PayerAvatar'
import { PanelHead } from './PanelHead'

export function FeeLine({ card, back, nextFee }: CardFee) {
  const { partner } = useHousehold()
  return (
    <Stack gap={0.75} sx={{ minWidth: 0 }}>
      <Row gap={1} sx={{ typography: 'body' }}>
        {partner && <PayerAvatar ownerId={card.ownerId} />}
        <Box component="span" title={card.name} sx={{ flex: 1, minWidth: 0, ...truncate }}>
          {card.name}
        </Box>
        <Box component="span" sx={tabularNums}>
          {fmtShortMoney(back)}
          <Box component="span" sx={{ color: 'text.secondary' }}> of {fmtDollars(card.annualFee)}</Box>
        </Box>
      </Row>
      <Box aria-hidden sx={{ height: 6, borderRadius: radius.pill, bgcolor: 'background.control', overflow: 'hidden' }}>
        <Box sx={{ height: '100%', width: `${clamp01(back / card.annualFee) * 100}%`, borderRadius: radius.pill, bgcolor: 'chart.spent' }} />
      </Box>
      <Box sx={{ typography: 'label', color: 'text.secondary' }}>
        {nextFee ? `Next fee ${fmtNearDay(nextFee)}` : 'Past 12 months, opening date unknown'}
      </Box>
    </Stack>
  )
}

export function CardFees({ cards, person }: { cards: Card[]; person: Member | undefined }) {
  const { me } = useHousehold()
  const fees = cards
    .map((card) => cardFee(card, today()))
    .toSorted((a, b) => b.card.annualFee - a.card.annualFee || b.back - a.back)
  const paid = fees.filter(({ card }) => card.annualFee > 0)
  const free = fees.filter(({ card }) => card.annualFee === 0)
  const whose = person && person.id !== me.id ? `${firstName(person)}’s` : 'your'

  return (
    <>
      <PanelHead label={`Back from ${whose} cards`} value={fmtShortMoney(sumMoney(fees, ({ back }) => back))}>
        {paid.length > 0
          ? `Against ${fmtDollars(sumMoney(paid, ({ card }) => card.annualFee))} a year in fees`
          : cards.length > 0
            ? 'No yearly fees'
            : 'No cards here yet'}
      </PanelHead>
      {paid.length > 0 && (
        <PanelSection title="Since each card’s last fee">
          <Stack gap={2} sx={{ mt: 0.5 }}>
            {paid.map((fee) => (
              <FeeLine key={fee.card.id} {...fee} />
            ))}
            {free.length > 0 && (
              <Typography variant="body" sx={{ color: 'text.secondary', textWrap: 'pretty' }}>
                No fee:{' '}
                {free.map(({ card, back }) => (back > 0 ? `${card.name} (${fmtShortMoney(back)} back)` : card.name)).join(', ')}
              </Typography>
            )}
          </Stack>
        </PanelSection>
      )}
    </>
  )
}
