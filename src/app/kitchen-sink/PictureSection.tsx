import Box from '@mui/material/Box'
import { Coupons } from '@/app/(app)/briefing/pictures/Coupons'
import { DayStrip } from '@/app/(app)/briefing/pictures/DayStrip'
import { MonthLine } from '@/app/(app)/briefing/pictures/MonthLine'
import { MoveBar } from '@/app/(app)/briefing/pictures/MoveBar'
import { PastSplits } from '@/app/(app)/briefing/pictures/PastSplits'
import { PriceStep } from '@/app/(app)/briefing/pictures/PriceStep'
import { ShareBar } from '@/app/(app)/briefing/pictures/ShareBar'
import { Trip } from '@/app/(app)/briefing/pictures/Trip'
import { UsualBars } from '@/app/(app)/briefing/pictures/UsualBars'
import { WeekBars } from '@/app/(app)/briefing/pictures/WeekBars'
import { Row } from '@/components/ui'
import { Cell, Section } from './Cell'
import { credit, credits, lastWeek, manyMerchants, pace, sameMerchant } from './sample'

function Sizes({ children }: { children: React.ReactNode[] }) {
  return (
    <Row gap={5} wrap align="start">
      {children.map((child, i) => (
        <Box key={i} sx={{ width: 236 }}>
          {child}
        </Box>
      ))}
    </Row>
  )
}

const month = { month: pace.month, planned: pace.planned, isOver: false }

export function PictureSection() {
  return (
    <Section
      id="pictures"
      title="Pictures"
      intro="The drawings beside each update. Every one shows a single comparison in black and grey, stays still, and says the same thing to a screen reader in one line."
    >
      <Cell name="MonthLine" use="Spending day by day against the plan. Point at a day, tap it, or use the arrow keys. This one is early in the month.">
        <MonthLine {...month} daily={pace.daily.slice(0, 4)} end={2450} />
      </Cell>
      <Cell name="MonthLine, heading over" use="Red starts where the line crosses the plan.">
        <MonthLine {...month} daily={pace.daily} end={2920} />
      </Cell>
      <Cell name="ShareBar" use="What each of you pays: split, all on one person, and the thick one above the whole list.">
        <Sizes>
          <ShareBar charges={sameMerchant} />
          <ShareBar charges={manyMerchants} />
          <ShareBar charges={[...sameMerchant, ...manyMerchants]} tall />
        </Sizes>
      </Cell>
      <Cell name="PastSplits" use="Each circle is a past charge, filled to the payer’s share. Left out when there are more than 24.">
        <Sizes>
          <PastSplits whose="Your" splits={[{ partnerPercent: 50, count: 3 }, { partnerPercent: 0, count: 2 }]} />
          <PastSplits whose="Sam’s" splits={[{ partnerPercent: 30, count: 15 }, { partnerPercent: 100, count: 9 }]} />
        </Sizes>
      </Cell>
      <Cell name="Coupons" use="Card credits about to end. Shows three at most.">
        <Sizes>
          <Coupons credits={credit.credits} />
          <Coupons credits={credits.credits} />
        </Sizes>
      </Cell>
      <Cell name="DayStrip" use="The week ahead, with the day something happens filled in.">
        <Sizes>
          <DayStrip from="2026-12-24" day="2026-12-28" />
          <DayStrip from="2026-12-28" day="2026-12-28" />
        </Sizes>
      </Cell>
      <Cell name="MoveBar" use="Where money goes. With four or more places, the smallest are added up.">
        <Sizes>
          <MoveBar moves={[{ label: 'Emergency Fund', amount: 212 }]} />
          <MoveBar moves={[{ label: 'Roth IRA', amount: 120 }, { label: 'Emergency Fund', amount: 212 }, { label: 'Travel', amount: 60 }]} />
          <MoveBar
            moves={[
              { label: 'Roth IRA', amount: 120 },
              { label: 'Emergency Fund', amount: 212 },
              { label: 'Travel', amount: 60 },
              { label: 'New roof and gutters', amount: 45 },
              { label: 'Car', amount: 30 },
            ]}
          />
        </Sizes>
      </Cell>
      <Cell name="PriceStep" use="A price that stayed the same, then went up.">
        <Sizes>
          <PriceStep day="2026-12-15" was={65} now={72} same={6} />
          <PriceStep day="2026-12-15" was={11.99} now={13.49} same={3} />
        </Sizes>
      </Cell>
      <Cell name="UsualBars" use="This month beside what’s usual by now.">
        <Sizes>
          <UsualBars spent={446} usual={340} />
          <UsualBars spent={1240} usual={95} />
        </Sizes>
      </Cell>
      <Cell name="WeekBars" use="Seven days, with the biggest one darker.">
        <Sizes>
          <WeekBars days={lastWeek.days} />
          <WeekBars days={lastWeek.days.map((d, i) => ({ ...d, amount: i === 2 ? 2480 : d.amount }))} />
        </Sizes>
      </Cell>
      <Cell name="Trip" use="From one day to another: a refund that came back, and a balance nobody has checked.">
        <Sizes>
          <Trip from={{ title: '$132.60', caption: 'Bought Dec 20' }} to={{ title: '$132.60', caption: 'Back Dec 23' }} />
          <Trip from={{ caption: 'Checked Nov 20' }} to={{ caption: 'Today' }} waiting />
        </Sizes>
      </Cell>
    </Section>
  )
}
