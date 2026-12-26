import Link from 'next/link'
import Button from '@mui/material/Button'
import MuiLink from '@mui/material/Link'
import { addDays } from '@/lib/date'
import { fmtDay, fmtMoney } from '@/lib/format'
import { firstName } from '@/lib/members'
import type { UpdateOf } from '@/lib/updates'
import { useHousehold } from '../../HouseholdContext'
import { DayStrip } from '../pictures/DayStrip'
import { UpdateShell } from './UpdateShell'

export function RenewsSoon({ update, ownerId, onCancelled }: { update: UpdateOf<'renewal'>; ownerId: string; onCancelled: () => void }) {
  const { name, day, days, price, partnerPercent, share } = update
  const { me, partner, members } = useHousehold()
  const person = members.find((m) => m.id === ownerId) ?? me
  const mine = person.id === me.id

  function splitWords(): string | null {
    if (!partner || partnerPercent === 0) return null
    const split = mine ? 'You split it' : 'It’s split'
    if (price == null || share == null) return partnerPercent === 50 ? `${split} 50/50.` : null
    const whose = mine ? 'your' : `${firstName(person)}’s`
    if (share === 0) return mine ? `${firstName(partner)} covers all of it.` : 'You cover all of it.'
    if (partnerPercent === 50) return `${split} 50/50, so ${whose} share is ${fmtMoney(share)}.`
    return `${mine ? 'Your' : whose} share is ${fmtMoney(share)}.`
  }

  const when = days > 1 ? `That’s in ${days} days.` : days === 1 ? 'That’s tomorrow.' : null
  return (
    <UpdateShell
      why={[when, splitWords()].filter(Boolean).join(' ')}
      picture={<DayStrip from={addDays(day, -days)} day={day} />}
      action={
        <Button
          variant="outlined"
          size="small"
          aria-label={`I cancelled ${name}`}
          onClick={(e) => e.detail < 2 && onCancelled()}
          sx={{ flex: 'none' }}
        >
          I cancelled it
        </Button>
      }
    >
      <strong>
        {name} renews {days === 0 ? 'today' : `on ${fmtDay(day)}`}
        {price != null && ` for ${fmtMoney(price)}`}.
      </strong>{' '}
      {price == null && 'The price isn’t known. '}
      <MuiLink component={Link} href={`/subscriptions?ownerId=${ownerId}`}>
        See all subscriptions
      </MuiLink>
    </UpdateShell>
  )
}
