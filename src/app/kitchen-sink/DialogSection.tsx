import Button from '@mui/material/Button'
import { Row } from '@/components/ui'
import { Cell, Section } from './Cell'
import { DemoDesk } from './DemoDesk'
import { undecidedSplit } from './sample'

export function DialogSection() {
  return (
    <Section id="dialogs" title="Dialogs" intro="These open from the menus and buttons above.">
      <DemoDesk charges={undecidedSplit}>
        {(desk, charges) => (
          <>
            <Cell name="NoteDialog" use="Tell the agent something about a charge.">
              <Row>
                <Button variant="outlined" size="small" onClick={() => desk.tell(charges)}>
                  Tell your agent
                </Button>
              </Row>
            </Cell>
            <Cell name="SplitShareDialog" use="Pick a share other than half.">
              <Row>
                <Button variant="outlined" size="small" onClick={() => desk.customSplit({ charges, files: true, onPick: (partnerPercent) => desk.edit(charges, { partnerPercent }) })}>
                  Another share…
                </Button>
              </Row>
            </Cell>
            <Cell name="DeleteTransactionDialog" use="Confirm before a charge is deleted for good.">
              <Row>
                <Button variant="outlined" size="small" color="error" onClick={() => desk.remove(charges[0]!)}>
                  Delete
                </Button>
              </Row>
            </Cell>
          </>
        )}
      </DemoDesk>
    </Section>
  )
}
