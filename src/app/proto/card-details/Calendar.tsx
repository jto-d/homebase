import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { ExitList, Row } from '@/components/ui'
import { addDays } from '@/lib/date'
import { fmtDay } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import { byDate, daysLeft, endsSoon, fmtCredit, leftOf, progress, unlocksText, type CardView, type Edits, type FeeYear, type SetUp } from './model'
import { Done, FeeBar, HowTo, NoPerks, OpenedPrompt, PerkRow, quiet, SetUpButton, sinceText, UseButton } from './parts'

function When({ day, words, children }: { day: string | null; words?: string; children: React.ReactNode }) {
  const [month, date] = day ? fmtDay(day).split(' ') : []
  const soon = endsSoon(day)
  return (
    <Row
      component="section"
      aria-label={day ? `By ${fmtDay(day)}` : words}
      align="start"
      gap={1.5}
      sx={{ px: 2.5, py: 1.5, borderTop: '1px solid', borderColor: 'divider' }}
    >
      <Box sx={{ flex: 'none', width: 44, pt: 0.75 }}>
        {day ? (
          <>
            <Typography variant="label" sx={{ color: soon ? 'warning.main' : 'text.secondary' }}>
              {month}
            </Typography>
            <Typography variant="title" sx={tabularNums}>
              {date}
            </Typography>
            {soon && (
              <Typography variant="label" sx={{ color: 'warning.main', whiteSpace: 'nowrap' }}>
                {daysLeft(day).replace(' left', '')}
              </Typography>
            )}
          </>
        ) : (
          <Typography variant="label" sx={{ ...quiet, pt: 0.5 }}>
            {words}
          </Typography>
        )}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        {children}
      </Box>
    </Row>
  )
}

function Fee({ year }: { year: FeeYear }) {
  return (
    <Box sx={{ pl: 2, py: 1 }}>
      <Row justify="between" align="baseline" gap={1} sx={tabularNums}>
        <Typography variant="body">{year.until ? 'Annual fee renews' : 'Annual fee'}</Typography>
        <Typography variant="bodyStrong">{fmtCredit(year.fee)}</Typography>
      </Row>
      <Typography variant="label" sx={{ mb: 1, ...quiet }}>
        {fmtCredit(year.back)} back {sinceText(year)}
      </Typography>
      <FeeBar year={year} />
    </Box>
  )
}

export function Calendar({ view, onUse, onSetUp, onOpened }: { view: CardView } & Edits) {
  const { open, setUps, done, year } = view
  const renews = year.until && addDays(year.until, 1)
  const offers = setUps.filter((s) => endsSoon(s.terms.endsOn))
  const later = setUps.filter((s) => !offers.includes(s))
  const offerDays = [...new Set(offers.map((s) => s.terms.endsOn!))]
  const dated = byDate(open)
  const groups = [
    ...dated,
    ...offerDays.filter((day) => !dated.some((g) => g.day === day)).map((day) => ({ day, known: true, credits: [] })),
  ].toSorted((a, b) => (a.day ?? '9999').localeCompare(b.day ?? '9999'))
  const setUpRow = (s: SetUp) => (
    <PerkRow key={s.terms.key} name={s.terms.name} sub={offers.includes(s) ? 'Not turned on yet' : unlocksText(s)}>
      <HowTo terms={s.terms} />
      <Box sx={{ mt: 1, ml: -1 }}>
        <SetUpButton terms={s.terms} onSetUp={onSetUp} />
      </Box>
    </PerkRow>
  )
  const before = groups.filter((g) => g.day && (!renews || g.day < renews))
  const after = groups.filter((g) => !before.includes(g))
  const show = (list: typeof groups) =>
    list.map(({ day, known, credits }) => (
      <When key={day ?? String(known)} day={day} words={known ? 'Any time' : 'Once a year'}>
        {!known && (
          <Box sx={{ pl: 2, pt: 0.5 }}>
            <OpenedPrompt onOpened={onOpened} why="Add when you opened the card." />
          </Box>
        )}
        <ExitList>
          {credits.map((c) => (
            <PerkRow key={c.terms.key} name={c.terms.name} sub={progress(c)} value={leftOf(c)}>
              <HowTo terms={c.terms} />
              <Box sx={{ mt: 1, ml: -1 }}>
                <UseButton credit={c} onUse={onUse} />
              </Box>
            </PerkRow>
          ))}
          {offers.filter((s) => s.terms.endsOn === day).map(setUpRow)}
        </ExitList>
      </When>
    ))

  return (
    <>
      {open.length + setUps.length + done.length === 0 && <NoPerks />}
      {show(before)}
      {year.fee > 0 && (
        <When day={renews} words="Every year">
          <Fee year={year} />
        </When>
      )}
      {show(after)}
      {later.length > 0 && (
        <When day={null} words="Not on yet">
          <ExitList>
            {later.map(setUpRow)}
          </ExitList>
        </When>
      )}
      <Done done={done} />
    </>
  )
}
