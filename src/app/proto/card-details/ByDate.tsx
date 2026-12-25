import Typography from '@mui/material/Typography'
import { PanelSection } from '@/app/(app)/PanelSection'
import { ExitList, Row, Stack } from '@/components/ui'
import { tabularNums } from '@/lib/sx'
import { byDate, daysLeft, dayWithYear, endsSoon, fmtCredit, leftOf, progress, unlocksText, type CardView, type Edits } from './model'
import { Done, FeeBar, HowTo, NoPerks, OpenedPrompt, PerkRow, quiet, SetUpButton, sinceText, UseButton } from './parts'

export function ByDate({ view, onUse, onSetUp, onOpened }: { view: CardView } & Edits) {
  const { open, setUps, done, year } = view
  const isEmpty = open.length + setUps.length + done.length === 0
  return (
    <>
      <PanelSection title="Annual fee">
        <Stack gap={1}>
          <Row justify="between" align="baseline" gap={1} sx={tabularNums}>
            <Typography variant="bodyStrong">{year.fee ? `${fmtCredit(year.back)} back of ${fmtCredit(year.fee)}` : 'No fee'}</Typography>
            <Typography variant="label" sx={quiet}>
              {year.fee || year.back ? sinceText(year) : ''}
            </Typography>
          </Row>
          <FeeBar year={year} />
        </Stack>
      </PanelSection>

      {isEmpty && <NoPerks />}

      {byDate(open).map(({ day, known, credits }) => (
        <PanelSection
          key={day ?? String(known)}
          title={day ? `Use by ${dayWithYear(day)}` : known ? 'Use any time' : 'Use once a year'}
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
