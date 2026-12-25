import Typography from '@mui/material/Typography'
import { PanelSection } from '@/app/(app)/PanelSection'
import { ExitList } from '@/components/ui'
import { byDate, daysLeft, endsSoon, groupTitle, leftOf, progress, unlocksText, type CardView, type Edits } from './model'
import { Done, FeeSection, HowTo, NoPerks, OpenedPrompt, PerkRow, SetUpButton, UseButton } from './parts'

export function ByDate({ view, onUse, onSetUp, onOpened }: { view: CardView } & Edits) {
  const { open, setUps, done, year } = view
  const isEmpty = open.length + setUps.length + done.length === 0
  return (
    <>
      <FeeSection year={year} />

      {isEmpty && <NoPerks />}

      {byDate(open).map(({ day, known, credits }) => (
        <PanelSection
          key={day ?? String(known)}
          title={groupTitle(day, known)}
          action={
            day && endsSoon(day) ? (
              <Typography variant="label" sx={{ color: 'warning.main' }}>
                {daysLeft(day)}
              </Typography>
            ) : undefined
          }
        >
          {!known && <OpenedPrompt onOpened={onOpened} why="These reset on the day you opened the card." />}
          <div>
            <ExitList>
              {credits.map((c) => (
                <PerkRow
                  key={c.terms.key}
                  name={c.terms.name}
                  sub={progress(c)}
                  value={leftOf(c)}
                  action={<UseButton credit={c} onUse={onUse} />}
                >
                  <HowTo terms={c.terms} />
                </PerkRow>
              ))}
            </ExitList>
          </div>
        </PanelSection>
      ))}

      {setUps.length > 0 && (
        <PanelSection title="Turn on first">
          <div>
            <ExitList>
              {setUps.map((s) => (
                <PerkRow key={s.terms.key} name={s.terms.name} sub={unlocksText(s)} action={<SetUpButton terms={s.terms} onSetUp={onSetUp} />}>
                  <HowTo terms={s.terms} />
                </PerkRow>
              ))}
            </ExitList>
          </div>
        </PanelSection>
      )}

      <Done done={done} />
    </>
  )
}
