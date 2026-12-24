import Typography from '@mui/material/Typography'
import { BriefingGroup } from '@/app/(app)/briefing/BriefingGroup'
import { Dot, Row, Stack } from '@/components/ui'
import { Cell, Section } from './Cell'
import { DemoDesk } from './DemoDesk'
import * as ideas from './ideas'
import { sameMerchant } from './sample'

function Needs({ feature }: { feature?: string }) {
  return (
    <Row gap={1} align="baseline">
      <Dot size={8} color={feature ? 'chart.warning' : 'chart.spent'} />
      <Typography variant="label">{feature ? `Needs ${feature}` : 'Today’s data is enough'}</Typography>
    </Row>
  )
}

export function IdeasSection() {
  return (
    <>
      <Section
        id="ideas-now"
        title="Ideas that today’s data can support"
        intro="Sketches with made-up numbers. They all use one new component: a sentence, a reason, and at most one button."
      >
        <Cell name="Month pace" use="Am I on track this month?" status={<Needs />}>
          <ideas.MonthPace />
        </Cell>
        <Cell name="Last week" use="A look back, shown on Mondays." status={<Needs />}>
          <ideas.LastWeek />
        </Cell>
        <Cell name="Running high" use="A category is above its usual level, before it goes over." status={<Needs />}>
          <ideas.OverTrend />
        </Cell>
        <Cell name="Price went up" use="The same place charges more than it used to." status={<Needs />}>
          <ideas.PriceChange />
        </Cell>
        <Cell name="Settle up" use="One of you owes the other enough to bother." status={<Needs />}>
          <ideas.SettleUp />
        </Cell>
        <Cell name="Close last month" use="Shown in the first days of a month, until the money is moved." status={<Needs />}>
          <ideas.CloseMonth />
        </Cell>
        <Cell name="Old balance" use="An account typed by hand hasn’t been checked in a month." status={<Needs />}>
          <ideas.StaleBalance />
        </Cell>
      </Section>
      <Section
        id="ideas-later"
        title="Ideas that need a new feature first"
        intro="Same component. Homebase doesn’t collect the data for these yet."
      >
        <Cell name="Upcoming bills" use="What’s still due, and what’s left after it." status={<Needs feature="recurring bill detection" />}>
          <ideas.UpcomingBills />
        </Cell>
        <Cell name="Refund" use="Money came back for something you filed." status={<Needs feature="refunds in bank sync" />}>
          <ideas.Refund />
        </Cell>
        <Cell name="Payday" use="A paycheck landed, and it differs from your budget." status={<Needs feature="income in bank sync" />}>
          <ideas.Payday />
        </Cell>
        <Cell name="Net worth" use="How the total moved over 30 days." status={<Needs feature="daily saved balances" />}>
          <ideas.NetWorth />
        </Cell>
      </Section>
      <Section
        id="ideas-page"
        title="How a mixed Briefing could read"
        intro="Updates first, at most three at a time, then the approvals. This is a sketch of the order, not a finished design."
      >
        <Stack gap={5} sx={{ maxWidth: 720 }}>
          <Stack gap={2}>
            <Typography variant="pageTitle" component="h3">
              You’re a little under budget, and 3 charges are ready.
            </Typography>
            <div>
              <ideas.MonthPace />
              <ideas.PriceChange />
              <ideas.SettleUp />
            </div>
          </Stack>
          <Stack gap={2}>
            <Typography variant="title" component="h4">
              Ready to approve
            </Typography>
            <DemoDesk charges={sameMerchant}>
              {(desk, charges) => <BriefingGroup group={{ key: 'mixed', charges }} desk={desk} />}
            </DemoDesk>
          </Stack>
        </Stack>
      </Section>
    </>
  )
}
