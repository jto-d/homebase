import { useState } from 'react'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { BankStatus } from '@/app/(app)/BankStatus'
import { ChargeRow } from '@/app/(app)/briefing/ChargeRow'
import { Expander } from '@/app/(app)/briefing/Expander'
import { CategoryWord, SplitWord } from '@/app/(app)/briefing/Word'
import { HouseholdProvider, useHousehold } from '@/app/(app)/HouseholdContext'
import { PersonSwitch } from '@/app/(app)/PersonSwitch'
import { ListRow, Row, Stack, SurfaceCard } from '@/components/ui'
import { Cell, Section } from './Cell'
import { DemoDesk } from './DemoDesk'
import { alex, brokenBanks, forRows, healthyBanks, PATHS, sam } from './sample'

function Words() {
  const [category, setCategory] = useState<string | null>(null)
  const [percent, setPercent] = useState(50)
  return (
    <Typography variant="paragraph" component="div">
      Goes to <CategoryWord value={category} paths={PATHS} onChange={setCategory} />,{' '}
      <SplitWord value={percent} other={sam.name} onChange={setPercent} onCustom={() => setPercent(35)} />.
    </Typography>
  )
}

function Banks() {
  const household = useHousehold()
  return (
    <Stack gap={3}>
      <HouseholdProvider value={{ ...household, banks: healthyBanks }}>
        <BankStatus />
      </HouseholdProvider>
      <HouseholdProvider value={{ ...household, banks: healthyBanks, syncing: true }}>
        <BankStatus />
      </HouseholdProvider>
      <HouseholdProvider value={{ ...household, banks: brokenBanks }}>
        <BankStatus />
      </HouseholdProvider>
    </Stack>
  )
}

export function PartsSection() {
  const [person, setPerson] = useState(alex.id)
  return (
    <Section id="parts" title="Small parts" intro="What the larger components are made of. New ones can use these too.">
      <Cell name="ChargeRow" use="One charge: plain, with a note and a changed amount, and a joint charge with a long name.">
        <DemoDesk charges={forRows}>
          {(desk, charges) => (
            <SurfaceCard>
              {charges.map((c, i) => (
                <ChargeRow key={c.id} charge={c} desk={desk} showReason last={i === charges.length - 1} />
              ))}
            </SurfaceCard>
          )}
        </DemoDesk>
      </Cell>
      <Cell name="Expander" use="Hides the evidence until someone wants it. Takes extra buttons beside it.">
        <Expander count={2} actions={<Button variant="subtle" size="small">Tell your agent</Button>}>
          <ListRow>Bookshop</ListRow>
          <ListRow last>Toy Shop</ListRow>
        </Expander>
      </Cell>
      <Cell name="CategoryWord and SplitWord" use="A word in a sentence that opens a menu.">
        <Words />
      </Cell>
      <Cell name="PersonSwitch" use="Whose briefing you’re reading, with a count of what waits.">
        <Row>
          <PersonSwitch value={person} onChange={setPerson} count={(id) => (id === alex.id ? 8 : 1)} />
        </Row>
      </Cell>
      <Cell name="BankStatus" use="Up to date, updating, and a bank that stopped.">
        <Banks />
      </Cell>
    </Section>
  )
}
