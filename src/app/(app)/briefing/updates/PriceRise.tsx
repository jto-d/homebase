import { roundCents } from '@/lib/budget'
import { fmtDay, fmtMoney } from '@/lib/format'
import type { UpdateOf } from '@/lib/updates'
import { PriceStep } from '../pictures/PriceStep'
import { SeeCharges } from './SeeCharges'
import { UpdateShell } from './UpdateShell'

export function PriceRise({ update, ownerId }: { update: UpdateOf<'price'>; ownerId: string }) {
  const { merchant, day, now, was, same } = update
  return (
    <UpdateShell
      why={`It was ${fmtMoney(was)} in each of the ${same} months before.`}
      picture={<PriceStep day={day} was={was} now={now} same={same} />}
      action={<SeeCharges query={merchant} ownerId={ownerId} />}
    >
      <strong>
        {merchant} went up {fmtMoney(roundCents(now - was))} a month.
      </strong>{' '}
      It charged {fmtMoney(now)} on {fmtDay(day)}.
    </UpdateShell>
  )
}
