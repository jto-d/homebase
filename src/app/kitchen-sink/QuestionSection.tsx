import { toast } from 'sonner'
import { BriefingQuestion } from '@/app/(app)/briefing/BriefingQuestion'
import type { Charge } from '@/app/(app)/briefing/digest'
import { NoteQuestion } from '@/app/(app)/briefing/NoteQuestion'
import { Cell, Section } from './Cell'
import { DemoDesk } from './DemoDesk'
import { askedNote, noteCandidates, undecidedSplit, unknown, withNote } from './sample'

function Question({ charges, solo }: { charges: Charge[]; solo?: boolean }) {
  return (
    <DemoDesk charges={charges} solo={solo}>
      {(desk, shown) => <BriefingQuestion group={{ key: 'question', charges: shown }} desk={desk} />}
    </DemoDesk>
  )
}

export function QuestionSection() {
  return (
    <Section id="answers" title="Needs an answer" intro="Your agent isn’t sure, so it asks. Each answer approves the charge.">
      <Cell name="BriefingQuestion, what was it" use="The category is unknown. The agent can offer guesses.">
        <Question charges={unknown} />
      </Cell>
      <Cell name="BriefingQuestion, how to split" use="The category is known and the split isn’t. The circles show how you split it before.">
        <Question charges={undecidedSplit} />
      </Cell>
      <Cell name="BriefingQuestion, with a note" use="You left a note and the agent hasn’t read it yet.">
        <Question charges={withNote} />
      </Cell>
      <Cell name="BriefingQuestion, one person" use="A household of one, so nothing asks about splits.">
        <Question charges={unknown} solo />
      </Cell>
      <Cell name="NoteQuestion" use="A note fits more than one charge.">
        <NoteQuestion
          note={askedNote}
          charges={noteCandidates}
          onPick={() => toast('Matched the note. Nothing was saved, this is a sample.')}
          onNone={() => toast('Kept the note waiting. Nothing was saved, this is a sample.')}
        />
      </Cell>
    </Section>
  )
}
