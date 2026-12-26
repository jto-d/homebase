import { BriefingGroup } from '@/app/(app)/briefing/BriefingGroup'
import { HouseholdProvider, useHousehold } from '@/app/(app)/HouseholdContext'
import { Cell, Section } from './Cell'
import { DemoDesk } from './DemoDesk'
import { fromNotes, manyMerchants, sameMerchant } from './sample'

function Alone({ children }: { children: React.ReactNode }) {
  const household = useHousehold()
  return <HouseholdProvider value={{ ...household, partner: null, members: [household.me] }}>{children}</HouseholdProvider>
}

export function ReadySection() {
  return (
    <Section id="ready" title="Ready to approve" intro="Your agent knows the category and the split. The bar shows what each of you pays. One click approves the whole group.">
      <Cell name="BriefingGroup" use="Several charges from one place, with the category’s icon.">
        <DemoDesk charges={sameMerchant}>{(desk, charges) => <BriefingGroup group={{ key: 'same', charges }} desk={desk} />}</DemoDesk>
      </Cell>
      <Cell name="BriefingGroup, many places" use="Different places that go to the same category.">
        <DemoDesk charges={manyMerchants}>{(desk, charges) => <BriefingGroup group={{ key: 'many', charges }} desk={desk} />}</DemoDesk>
      </Cell>
      <Cell name="BriefingGroup, from notes" use="Charges sorted from what one of you told the agent. Starts open.">
        <DemoDesk charges={fromNotes}>{(desk, charges) => <BriefingGroup group={{ key: 'noted', charges }} desk={desk} />}</DemoDesk>
      </Cell>
      <Cell name="BriefingGroup, one person" use="A household of one, so there is no bar.">
        <Alone>
          <DemoDesk charges={manyMerchants} solo>{(desk, charges) => <BriefingGroup group={{ key: 'alone', charges }} desk={desk} />}</DemoDesk>
        </Alone>
      </Cell>
    </Section>
  )
}
