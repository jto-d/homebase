import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { Row, Stack } from '@/components/ui'
import { clamp01, fmtDay, fmtDollars, fmtNearDay } from '@/lib/format'
import { firstName } from '@/lib/members'
import { tabularNums, truncate } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import { useHousehold } from '../../(app)/HouseholdContext'
import { PayerAvatar } from '../../(app)/transactions/PayerAvatar'
import { shortDollars, type Fee, type Item, type SampleUse } from './model'
import type { Acts } from './UseButton'

export const quiet = { color: 'text.secondary' }
export const topLine = { borderTop: '1px solid', borderColor: 'divider' }

export function Meter({ part }: { part: number }) {
  return (
    <Box aria-hidden sx={{ height: 6, borderRadius: radius.pill, bgcolor: 'background.control', overflow: 'hidden' }}>
      <Box sx={{ height: '100%', width: `${clamp01(part) * 100}%`, borderRadius: radius.pill, bgcolor: 'chart.spent' }} />
    </Box>
  )
}

export function FeeLine({ fee }: { fee: Fee }) {
  const { card, back, renews } = fee
  return (
    <Stack gap={0.75} sx={{ minWidth: 0 }}>
      <Row gap={1} sx={{ typography: 'body' }}>
        <PayerAvatar ownerId={card.ownerId} />
        <Box component="span" sx={{ flex: 1, minWidth: 0, ...truncate }}>
          {card.product.name}
        </Box>
        <Box component="span" sx={tabularNums}>
          {fmtDollars(back)}
          <Box component="span" sx={quiet}> of {fmtDollars(fee.fee)}</Box>
        </Box>
      </Row>
      <Meter part={back / fee.fee} />
      <Box sx={{ typography: 'label', ...quiet }}>
        {renews ? `Next fee ${fmtNearDay(renews)}` : 'Past 12 months, opening date unknown'}
      </Box>
    </Stack>
  )
}

export function NoFeeCards({ fees }: { fees: Fee[] }) {
  if (fees.length === 0) return null
  return (
    <Typography variant="body" sx={{ ...quiet, textWrap: 'pretty' }}>
      No fee:{' '}
      {fees.map((f) => `${f.card.product.name}${f.back > 0 ? ` (${fmtDollars(f.back)} back)` : ''}`).join(', ')}
    </Typography>
  )
}

export function UsesList({ item, uses, acts }: { item: Item; uses: SampleUse[]; acts: Acts }) {
  return uses.toSorted((a, b) => b.day.localeCompare(a.day)).map((u) => (
    <Row key={u.id} gap={1} sx={{ minHeight: 32, typography: 'body', ...tabularNums }}>
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
        {u.amount > 0 ? shortDollars(u.amount) : 'Used once'}
        <Box component="span" sx={quiet}>
          , {fmtDay(u.day)}{u.viaAgent && ', by your agent'}
        </Box>
      </Box>
      <Button variant="subtle" size="small" onClick={() => acts.undo(item, u.id)} sx={{ mr: -1.25 }}>
        Undo
      </Button>
    </Row>
  ))
}

export function HowTo({ item }: { item: Item }) {
  const { perk, status } = item
  const isWaiting = status.state === 'needsSetup' && perk.needs
  return (
    <Stack gap={1} sx={{ maxWidth: '60ch', typography: 'body', ...quiet, textWrap: 'pretty' }}>
      {isWaiting && <Box sx={{ color: 'text.primary' }}>{perk.needs}</Box>}
      <Box>{perk.how}</Box>
      <Link href={perk.source} target="_blank" rel="noreferrer" sx={{ alignSelf: 'flex-start', typography: 'label' }}>
        Terms, checked {fmtDay(perk.checkedOn)}
      </Link>
    </Stack>
  )
}

export function Nothing({ view, next }: { view: string; next: string }) {
  const { me, members } = useHousehold()
  const person = members.find((m) => m.id === view)
  return (
    <Stack gap={0.5} sx={{ px: 2.5, py: 3 }}>
      <Typography variant="panelTitle" component="h2">
        Nothing left to use
      </Typography>
      <Typography variant="paragraph" sx={{ ...quiet, textWrap: 'pretty' }}>
        {person ? (person.id === me.id ? 'You’ve' : `${firstName(person)} has`) : 'You’ve both'} used every perk. Monthly ones come back {next}.
      </Typography>
    </Stack>
  )
}
