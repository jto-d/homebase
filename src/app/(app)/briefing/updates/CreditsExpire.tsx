import Link from 'next/link'
import MuiLink from '@mui/material/Link'
import { fmtDay, fmtShortMoney, weekdayName } from '@/lib/format'
import { firstName } from '@/lib/members'
import type { ExpiringCredit, UpdateOf } from '@/lib/updates'
import { useHousehold } from '../../HouseholdContext'
import { SpendButton } from '../../UseButton'
import { Coupons } from '../pictures/Coupons'
import { UpdateShell } from './UpdateShell'

const COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five']

function when({ days, lastDay }: ExpiringCredit): string {
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  return days < 7 ? weekdayName(lastDay) : `on ${fmtDay(lastDay)}`
}

const nameOf = ({ left, terms }: ExpiringCredit) => `${fmtShortMoney(left)} ${terms.brief.credit}`

export function CreditsExpire({
  update: { credits },
  ownerId,
  onUse,
}: {
  update: UpdateOf<'credits'>
  ownerId: string
  onUse: (credit: ExpiringCredit, amount: number) => void
}) {
  const { me, members } = useHousehold()
  const owner = members.find((m) => m.id === ownerId) ?? me
  const theirs = owner.id === me.id ? null : `${firstName(owner)}’s`

  if (credits.length === 1) {
    const credit = credits[0]!
    const { terms, cardName, left, nextUse } = credit
    return (
      <UpdateShell
        why={`${terms.brief.how}, paid with ${terms.brief.paidWith ?? `the ${cardName}`}.`}
        picture={<Coupons credits={credits} />}
        action={<SpendButton terms={terms} left={left} nextUse={nextUse} outlined onSpend={(amount) => onUse(credit, amount)} />}
      >
        <strong>
          {theirs ?? 'Your'} {nameOf(credit)} credit expires {when(credit)}.
        </strong>
      </UpdateShell>
    )
  }

  const names = credits.map(nameOf)
  const last = credits.reduce((a, b) => (b.days > a.days ? b : a))
  const by = credits.every((c) => c.days === last.days) ? '' : 'by '
  return (
    <UpdateShell why={`${names.slice(0, -1).join(', ')} and ${names.at(-1)}.`} picture={<Coupons credits={credits} />}>
      <strong>
        {COUNT[credits.length] ?? credits.length} card credits expire {by}
        {when(last)}.
      </strong>{' '}
      <MuiLink component={Link} href="/accounts?view=perks">
        See {theirs ?? 'your'} perks
      </MuiLink>
    </UpdateShell>
  )
}
