import { useState } from 'react'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { PanelSection } from '@/app/(app)/PanelSection'
import { focusRing } from '@/app/(app)/navItems'
import { Chevron, Row, Stack } from '@/components/ui'
import type { CatalogPerk } from '@/lib/cardCatalog'
import { COARSE, HOVER, tabularNums, TOUCH_SIZE } from '@/lib/sx'
import { icon } from '@/lib/tokens'
import {
  byDate,
  dayWithYear,
  deadline,
  endsSoon,
  fmtCredit,
  howOften,
  leftOf,
  unlocksText,
  whyDone,
  type CardView,
  type Credit,
  type Edits,
  type SetUp,
} from './model'
import { FeeBar, NoPerks, OpenedPrompt, plainButton, quiet, SetUpButton, sinceText, UseButton } from './parts'

const SHOWN = 3

function LinkRow({ name, sub, value, isCount, onClick }: { name: string; sub?: string; value?: string; isCount?: boolean; onClick: () => void }) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      sx={{
        ...plainButton,
        alignItems: 'center',
        gap: 1,
        width: '100%',
        minHeight: 48,
        px: 2.5,
        py: 0.75,
        borderRadius: 0,
        [COARSE]: { minHeight: TOUCH_SIZE },
        [HOVER]: { '&:hover': { bgcolor: 'hover.row' } },
        '&:active': { bgcolor: 'hover.control' },
        ...focusRing,
      }}
    >
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
        <Box component="span" sx={{ display: 'block', typography: 'body', textWrap: 'pretty' }}>
          {name}
        </Box>
        {sub && (
          <Box component="span" sx={{ display: 'block', typography: 'label', ...quiet }}>
            {sub}
          </Box>
        )}
      </Box>
      <Box component="span" sx={{ flex: 'none', typography: isCount ? 'body' : 'bodyStrong', color: isCount ? 'text.secondary' : 'text.primary', ...tabularNums }}>
        {value}
      </Box>
      <Box component="span" sx={{ display: 'flex', ...quiet }}>
        <Chevron open={false} />
      </Box>
    </Box>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box component="section" aria-label={title} sx={{ py: 1, borderTop: '1px solid', borderColor: 'divider' }}>
      <Typography variant="label" sx={{ px: 2.5, py: 0.75, ...quiet }}>
        {title}
      </Typography>
      {children}
    </Box>
  )
}

function Page({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <Box>
      <Row gap={0.5} sx={{ px: 1.5, py: 2 }}>
        <IconButton autoFocus aria-label="Back" onClick={onBack} sx={{ my: -0.75, color: 'text.secondary' }}>
          <ArrowBackIcon sx={{ fontSize: icon.lg }} />
        </IconButton>
        <Typography variant="panelTitle" component="h2" sx={{ m: 0, textWrap: 'balance' }}>
          {title}
        </Typography>
      </Row>
      {children}
    </Box>
  )
}

function Terms({ terms }: { terms: CatalogPerk }) {
  return (
    <PanelSection title="How to get it">
      <Typography variant="paragraph" sx={{ textWrap: 'pretty' }}>
        {terms.how}
      </Typography>
      <Typography variant="label" sx={{ mt: 1, ...quiet }}>
        <Link href={terms.source} target="_blank" rel="noreferrer" color="inherit">
          Terms
        </Link>
        , checked {dayWithYear(terms.checkedOn)}
      </Typography>
    </PanelSection>
  )
}

function PerkPage({ credit, onBack, onUse }: { credit: Credit; onBack: () => void; onUse: Edits['onUse'] }) {
  const { terms, status, uses } = credit
  const isDone = status.state === 'used'
  return (
    <Page title={terms.name} onBack={onBack}>
      <Stack gap={2} sx={{ px: 2.5, pt: 0.5, pb: 2.5 }}>
        <Stack gap={0.75}>
          <Typography variant="statXl">{isDone ? 'Used' : status.left !== null ? `${fmtCredit(status.left)} left` : leftOf(credit) || 'Ready to use'}</Typography>
          <Typography variant="body" sx={quiet}>
            {isDone ? whyDone(credit) : `${deadline(credit)}. ${howOften(terms)}.`}
          </Typography>
        </Stack>
        {!isDone && <UseButton wide credit={credit} onUse={onUse} />}
      </Stack>
      <Terms terms={terms} />
      {uses.some((u) => u.amount > 0) && (
        <PanelSection title="When you used it">
          {uses.toReversed().map((u) => (
            <Row key={u.id} justify="between" sx={{ minHeight: 28, typography: 'body', ...tabularNums }}>
              {dayWithYear(u.day)}
              <span>{fmtCredit(u.amount)}</span>
            </Row>
          ))}
        </PanelSection>
      )}
    </Page>
  )
}

function SetUpPage({ setUp, onBack, onSetUp }: { setUp: SetUp; onBack: () => void; onSetUp: Edits['onSetUp'] }) {
  return (
    <Page title={setUp.terms.name} onBack={onBack}>
      <Stack gap={2} sx={{ px: 2.5, pt: 0.5, pb: 2.5 }}>
        <Stack gap={0.75}>
          <Typography variant="statXl">Not on yet</Typography>
          <Typography variant="body" sx={quiet}>
            {unlocksText(setUp)}
          </Typography>
        </Stack>
        <SetUpButton wide terms={setUp.terms} onSetUp={onSetUp} />
      </Stack>
      <Terms terms={setUp.terms} />
    </Page>
  )
}

export function ShortList({ view, head, settings, onUse, onSetUp, onOpened }: { view: CardView; head: React.ReactNode; settings: React.ReactNode } & Edits) {
  const [path, setPath] = useState<string[]>([])
  const { open, setUps, done, year } = view
  const at = path.at(-1)
  const go = (page: string) => setPath([...path, page])
  const back = () => setPath(path.slice(0, -1))
  const total = open.length + setUps.length + done.length

  const credit = [...open, ...done].find((c) => c.terms.key === at)
  if (credit) return <PerkPage credit={credit} onBack={back} onUse={onUse} />
  const setUp = setUps.find((s) => s.terms.key === at)
  if (setUp) return <SetUpPage setUp={setUp} onBack={back} onSetUp={onSetUp} />

  const perkRow = (c: Credit) => (
    <LinkRow key={c.terms.key} name={c.terms.name} sub={deadline(c)} value={leftOf(c)} onClick={() => go(c.terms.key)} />
  )

  if (at === 'all') {
    return (
      <Page title="All perks" onBack={back}>
        {byDate(open).map(({ day, known, credits }) => (
          <Group key={day ?? String(known)} title={day ? `Use by ${dayWithYear(day)}` : known ? 'Use any time' : 'Use once a year'}>
            {!known && (
              <Box sx={{ px: 2.5, pb: 1 }}>
                <OpenedPrompt onOpened={onOpened} why="These reset on the day you opened the card." />
              </Box>
            )}
            {credits.map((c) => (
              <LinkRow key={c.terms.key} name={c.terms.name} value={leftOf(c)} onClick={() => go(c.terms.key)} />
            ))}
          </Group>
        ))}
        {setUps.length > 0 && (
          <Group title="Turn on first">
            {setUps.map((s) => (
              <LinkRow key={s.terms.key} name={s.terms.name} sub={unlocksText(s)} onClick={() => go(s.terms.key)} />
            ))}
          </Group>
        )}
        {done.length > 0 && (
          <Group title="Used or already on">
            {done.map((c) => (
              <LinkRow key={c.terms.key} name={c.terms.name} sub={whyDone(c)} onClick={() => go(c.terms.key)} />
            ))}
          </Group>
        )}
      </Page>
    )
  }

  const soon = open.filter((c) => endsSoon(c.status.lastDay))
  const offers = setUps.filter((s) => endsSoon(s.terms.endsOn))
  const next = (soon.length + offers.length > 0 ? soon : open).slice(0, SHOWN)

  return (
    <>
      {head}
      {total > 0 ? (
        <Group title={soon.length + offers.length > 0 ? 'Ending soon' : 'Next to use'}>
          {next.map(perkRow)}
          {offers.map((s) => (
            <LinkRow key={s.terms.key} name={s.terms.name} sub={unlocksText(s)} onClick={() => go(s.terms.key)} />
          ))}
          {next.length + offers.length === 0 && (
            <Typography variant="body" sx={{ px: 2.5, py: 0.75, ...quiet }}>
              {setUps.length > 0 ? 'Nothing to use until you turn a perk on.' : 'Everything is used for now.'}
            </Typography>
          )}
          <LinkRow name="All perks" isCount value={String(total)} onClick={() => go('all')} />
        </Group>
      ) : (
        <NoPerks />
      )}
      {year.fee > 0 && (
        <PanelSection title="Annual fee">
          <Stack gap={1}>
            <Typography variant="body" sx={tabularNums}>
              {year.back >= year.fee ? 'Paid for itself: ' : ''}
              {fmtCredit(year.back)} back of {fmtCredit(year.fee)} {sinceText(year)}
            </Typography>
            <FeeBar year={year} />
          </Stack>
        </PanelSection>
      )}
      {settings}
    </>
  )
}
