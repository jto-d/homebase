import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { PanelSection } from '@/app/(app)/PanelSection'
import { ExitList } from '@/components/ui'
import { sumMoney } from '@/lib/budget'
import { plural } from '@/lib/format'
import { byDate, daysLeft, endsSoon, fmtCredit, groupTitle, leftOf, progress, unlocksText, type CardView, type Credit, type Edits } from './model'
import { Done, Expander, FeeSection, HowTo, NoPerks, OpenedPrompt, PerkRow, SetUpButton, UseButton } from './parts'

export function Folded({ view, onUse, onSetUp, onOpened }: { view: CardView } & Edits) {
  const { open, setUps, done, year } = view
  const groups = byDate(open)
  const anySoon = groups.some((g) => g.day && endsSoon(g.day))
  const rows = (credits: Credit[]) => (
    <div>
      <ExitList>
        {credits.map((c) => (
          <PerkRow key={c.terms.key} name={c.terms.name} sub={progress(c)} value={leftOf(c)} action={<UseButton credit={c} onUse={onUse} />}>
            <HowTo terms={c.terms} />
          </PerkRow>
        ))}
      </ExitList>
    </div>
  )

  return (
    <>
      <FeeSection year={year} />
      {open.length + setUps.length + done.length === 0 && <NoPerks />}
      {groups.map(({ day, known, credits }, i) => {
        const key = day ?? String(known)
        const title = groupTitle(day, known)
        if (day && endsSoon(day)) {
          return (
            <PanelSection
              key={key}
              title={title}
              action={
                <Typography variant="label" sx={{ color: 'warning.main' }}>
                  {daysLeft(day)}
                </Typography>
              }
            >
              {rows(credits)}
            </PanelSection>
          )
        }
        const total = sumMoney(credits, (c) => c.status.left ?? 0)
        return (
          <Expander key={key} title={title} value={`${plural(credits.length, 'perk')}${total ? `, ${fmtCredit(total)}` : ''}`} startOpen={!anySoon && i === 0}>
            <Box sx={{ px: 2.5, pb: 2 }}>
              {!known && <OpenedPrompt onOpened={onOpened} why="These reset on the day you opened the card." />}
              {rows(credits)}
            </Box>
          </Expander>
        )
      })}
      {setUps.length > 0 && (
        <Expander title="Turn on first" count={setUps.length} startOpen={open.length === 0 || setUps.some((s) => endsSoon(s.terms.endsOn))}>
          <Box sx={{ px: 2.5, pb: 2 }}>
            <ExitList>
              {setUps.map((s) => (
                <PerkRow key={s.terms.key} name={s.terms.name} sub={unlocksText(s)} action={<SetUpButton terms={s.terms} onSetUp={onSetUp} />}>
                  <HowTo terms={s.terms} />
                </PerkRow>
              ))}
            </ExitList>
          </Box>
        </Expander>
      )}
      <Done done={done} />
    </>
  )
}
