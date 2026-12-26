import { fmtDollars, plural } from '@/lib/format'
import type { UpdateOf } from '@/lib/updates'
import { UsualBars } from '../pictures/UsualBars'
import { SeeCharges } from './SeeCharges'
import { UpdateShell } from './UpdateShell'

export function RunningHigh({ update, ownerId }: { update: UpdateOf<'high'>; ownerId: string }) {
  const { label, spent, usual, count, usualCount, left } = update
  return (
    <UpdateShell
      why={`${plural(count, 'charge')} so far, against a usual ${usualCount}. ${fmtDollars(left)} of its budget is left.`}
      picture={<UsualBars spent={spent} usual={usual} />}
      action={<SeeCharges query={label} ownerId={ownerId} />}
    >
      <strong>{label} is running high.</strong> {fmtDollars(spent)} so far, against a usual {fmtDollars(usual)} by this
      day of the month.
    </UpdateShell>
  )
}
