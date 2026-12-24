import { BriefingGroup } from '@/app/(app)/briefing/BriefingGroup'
import { Cell, Section } from './Cell'
import { DemoDesk } from './DemoDesk'
import { fromNotes, manyMerchants, sameMerchant } from './sample'

export function ReadySection() {
  return (
    <Section id="ready" title="Ready to approve" intro="Your agent knows the category and the split. One click files the whole group.">
      <Cell name="BriefingGroup" use="Several charges from one place.">
        <DemoDesk charges={sameMerchant}>{(desk, charges) => <BriefingGroup group={{ key: 'same', charges }} desk={desk} />}</DemoDesk>
      </Cell>
      <Cell name="BriefingGroup, many places" use="Different places that go to the same category.">
        <DemoDesk charges={manyMerchants}>{(desk, charges) => <BriefingGroup group={{ key: 'many', charges }} desk={desk} />}</DemoDesk>
      </Cell>
      <Cell name="BriefingGroup, from notes" use="Charges sorted from what one of you told the agent. Starts open.">
        <DemoDesk charges={fromNotes}>{(desk, charges) => <BriefingGroup group={{ key: 'noted', charges }} desk={desk} />}</DemoDesk>
      </Cell>
    </Section>
  )
}
