import { toast } from 'sonner'
import { RefundArrived } from '@/app/(app)/briefing/RefundArrived'
import { RefundLate } from '@/app/(app)/briefing/RefundLate'
import { RefundWaiting } from '@/app/(app)/briefing/RefundWaiting'
import { CreditsExpire } from '@/app/(app)/briefing/updates/CreditsExpire'
import { LastMonth } from '@/app/(app)/briefing/updates/LastMonth'
import { LastWeek } from '@/app/(app)/briefing/updates/LastWeek'
import { MonthPace } from '@/app/(app)/briefing/updates/MonthPace'
import { OldBalance } from '@/app/(app)/briefing/updates/OldBalance'
import { PriceRise } from '@/app/(app)/briefing/updates/PriceRise'
import { RenewsSoon } from '@/app/(app)/briefing/updates/RenewsSoon'
import { RunningHigh } from '@/app/(app)/briefing/updates/RunningHigh'
import { Cell, Section } from './Cell'
import { SurfaceCard } from '@/components/ui'
import { alex, awaitedRefund, credit, credits, lastMonth, lastWeek, matchedRefund, oldBalance, pace, paceNew, paceOver, priceRise, renewal, runningHigh, unclearRefund } from './sample'

const none = { count: 0, total: 0 }
const some = { count: 5, total: 172.4 }
const sample = () => toast('Nothing was saved, this is a sample.')

export function UpdateSection() {
  return (
    <Section id="updates" title="Updates" intro="A sentence, a reason, at most one button, and a picture of the number that matters. Each shows only when it has something to say.">
      <Cell name="CreditsExpire" use="A card credit ends in the next 7 days, and its owner bought that kind of thing in the past 3 months. Always first.">
        <CreditsExpire update={credit} ownerId={alex.id} onUse={sample} />
      </Cell>
      <Cell name="CreditsExpire, several" use="More than one, so it links to the Perks tab.">
        <CreditsExpire update={credits} ownerId={alex.id} onUse={sample} />
      </Cell>
      <Cell name="RenewsSoon" use="A yearly subscription renews in the next 5 days. Next in line, and never behind the button.">
        <RenewsSoon update={renewal} ownerId={alex.id} onCancelled={sample} />
      </Cell>
      <Cell name="MonthPace" use="Always there once the month has a budget.">
        <MonthPace update={pace} waiting={some} />
      </Cell>
      <Cell name="MonthPace, no history" use="Fewer than two full months to compare with.">
        <MonthPace update={paceNew} waiting={none} />
      </Cell>
      <Cell name="MonthPace, over" use="The whole month is over budget.">
        <MonthPace update={paceOver} waiting={none} />
      </Cell>
      <Cell name="LastMonth" use="Days 1 to 14, until the money is moved.">
        <LastMonth update={lastMonth} onMoved={sample} />
      </Cell>
      <Cell name="PriceRise" use="A monthly charge that was the same for three months or more went up. Stays two weeks.">
        <PriceRise update={priceRise} ownerId={alex.id} />
      </Cell>
      <Cell name="RunningHigh" use="A category is well above its usual level but not over budget yet. From day 8.">
        <RunningHigh update={runningHigh} ownerId={alex.id} />
      </Cell>
      <Cell name="LastWeek" use="Monday to Wednesday.">
        <LastWeek update={lastWeek} waiting={none} />
      </Cell>
      <Cell name="OldBalance" use="A hand-typed balance nobody has checked in 30 days.">
        <OldBalance update={oldBalance} onBalance={sample} />
      </Cell>
      <Cell name="RefundArrived" use="The bank reported a refund, and one charge fits best.">
        <RefundArrived refund={matchedRefund} onApply={sample} onIgnore={sample} />
      </Cell>
      <Cell name="RefundArrived, unclear" use="A refund that could belong to several charges.">
        <RefundArrived refund={unclearRefund} onApply={sample} onIgnore={sample} />
      </Cell>
      <Cell name="RefundLate" use="Nobody has seen an expected refund for 30 days.">
        <RefundLate charge={awaitedRefund} onKeep={sample} onFinish={sample} />
      </Cell>
      <Cell name="RefundWaiting" use="A refund you expect. Listed at the bottom of Briefing.">
        <SurfaceCard>
          <RefundWaiting charge={awaitedRefund} last onFinish={sample} />
        </SurfaceCard>
      </Cell>
    </Section>
  )
}
