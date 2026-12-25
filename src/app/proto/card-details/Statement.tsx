import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { PanelSection } from '@/app/(app)/PanelSection'
import { ExitList, Row } from '@/components/ui'
import { plural } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import { deadline, dayWithYear, fmtCredit, leftOf, unlocksText, type CardView, type Edits, type FeeYear } from './model'
import { Done, HowTo, NoPerks, OpenedPrompt, PerkRow, quiet, SetUpButton, UseButton } from './parts'

function Line({ label, note, value }: { label: string; note?: string; value: string }) {
  return (
    <Row justify="between" align="baseline" gap={2} sx={{ py: 0.5, typography: 'body', ...tabularNums }}>
      <Box component="span" sx={{ minWidth: 0, textWrap: 'pretty' }}>
        {label}
        {note && (
          <Box component="span" sx={{ typography: 'label', ...quiet }}>
            {' '}
            {note}
          </Box>
        )}
      </Box>
      <Box component="span" sx={{ flex: 'none' }}>
        {value}
      </Box>
    </Row>
  )
}

function total({ back, fee }: FeeYear): { label: string; value: string } {
  if (back === fee) return { label: 'Even with the fee', value: fmtCredit(0) }
  return back > fee
    ? { label: 'You’re ahead', value: `+${fmtCredit(back - fee)}` }
    : { label: 'Still to earn back', value: fmtCredit(fee - back) }
}

export function Statement({ view, onUse, onSetUp, onOpened }: { view: CardView } & Edits) {
  const { open, setUps, done, year } = view
  const sum = total(year)

  return (
    <>
      <PanelSection title={year.fee === 0 && year.back === 0 ? 'This card' : year.since ? `${dayWithYear(year.since)} to ${dayWithYear(year.until!)}` : 'Last 12 months'}>
        <Line label="Annual fee" value={year.fee ? `−${fmtCredit(year.fee)}` : 'None'} />
        {year.uses.map((u) => (
          <Line key={u.terms.key} label={u.terms.name} note={u.count > 1 ? plural(u.count, 'time') : undefined} value={`+${fmtCredit(u.amount)}`} />
        ))}
        {(year.fee > 0 || year.back > 0) && (
          <Row justify="between" align="baseline" sx={{ mt: 0.5, pt: 1.25, borderTop: '1px solid', borderColor: 'divider', ...tabularNums }}>
            <Typography variant="bodyStrong">{sum.label}</Typography>
            <Typography variant="statLg">{sum.value}</Typography>
          </Row>
        )}
        {!year.since && (
          <Box sx={{ mt: 1 }}>
            <OpenedPrompt onOpened={onOpened} why="Add the date you opened it to match your fee year." />
          </Box>
        )}
      </PanelSection>

      {open.length + setUps.length + done.length === 0 && <NoPerks />}
      {open.length > 0 && (
        <PanelSection title="Left to use">
          <div>
            <ExitList>
              {open.map((c) => (
                <PerkRow key={c.terms.key} name={c.terms.name} sub={deadline(c)} value={leftOf(c)}>
                  <HowTo terms={c.terms} />
                  <Box sx={{ mt: 1, ml: -0.75 }}>
                    <UseButton credit={c} onUse={onUse} />
                  </Box>
                </PerkRow>
              ))}
            </ExitList>
          </div>
        </PanelSection>
      )}
      {setUps.length > 0 && (
        <PanelSection title="Not turned on yet">
          <div>
            <ExitList>
              {setUps.map((s) => (
                <PerkRow key={s.terms.key} name={s.terms.name} sub={unlocksText(s)}>
                  <HowTo terms={s.terms} />
                  <Box sx={{ mt: 1, ml: -0.75 }}>
                    <SetUpButton terms={s.terms} onSetUp={onSetUp} />
                  </Box>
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
