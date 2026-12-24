import Typography from '@mui/material/Typography'
import { Dot, Row } from '@/components/ui'
import { Cell, Section } from './Cell'
import * as ideas from './ideas'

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
    <Section id="ideas" title="Ideas, not built" intro="Sketches with made-up numbers. Most need Homebase to collect something new first.">
      <Cell name="Settle up" use="One of you owes the other enough to bother." status={<Needs />}>
        <ideas.SettleUp />
      </Cell>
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
  )
}
