import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import { CatGlyph, Dot, EmptyState, Row, Stack } from '@/components/ui'
import type { Member } from '@/components/MemberAvatar'
import { bestCardRows, type BestCardRow } from '@/lib/bestCards'
import type { RewardsProgram } from '@/lib/cardCatalog'
import { today } from '@/lib/date'
import { earnedName, ownedProducts, POINT_CENTS, POINT_NAMES, rateName, type Earned } from '@/lib/earning'
import { capitalize, fmtNearDay, fmtPercent } from '@/lib/format'
import { firstName } from '@/lib/members'
import { HOVER, listInset, roundedRowInset, tabularNums } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import type { BudgetLine } from '@/server/budget'
import type { Card } from '@/server/cards'
import { DetailsSheet } from '../DetailsSheet'
import { useHousehold } from '../HouseholdContext'
import { focusRing } from '../navItems'
import { PanelLayout } from '../PanelLayout'
import { PanelSection } from '../PanelSection'
import { PanelHead } from './PanelHead'

const PROGRAMS = Object.keys(POINT_CENTS) as RewardsProgram[]

const buttonId = (id: string) => `best-${id}`

function Rate({ earned, children }: { earned: Earned; children?: React.ReactNode }) {
  const { product, next } = earned
  return (
    <Row component="span" gap={0.75} sx={{ typography: 'label', color: 'text.secondary' }}>
      {next && <Dot size={6} color="chart.warning" />}
      {earnedName(earned)}
      {next && `, ${rateName(product, next.rate)} from ${fmtNearDay(next.from)}`}
      {children}
    </Row>
  )
}

function LineRow({ row, isPhone, selected, onSelect }: { row: BestCardRow; isPhone: boolean; selected: boolean; onSelect: () => void }) {
  const { line, where, startsLine, ranked } = row
  const best = ranked[0]!
  const worth = fmtPercent(best.centsBack)
  return (
    <Box
      id={buttonId(row.id)}
      component="button"
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr) auto', md: 'minmax(0, 1fr) minmax(0, 1fr) 56px' },
        columnGap: 2,
        alignItems: 'center',
        width: 'calc(100% - 16px)',
        mx: 1,
        ...roundedRowInset,
        '&:not(:first-of-type)': { mt: startsLine ? 0.5 : 0 },
        minHeight: { xs: 56, md: 44 },
        border: 0,
        borderRadius: radius.inner,
        fontFamily: 'inherit',
        typography: 'body',
        color: 'text.primary',
        textAlign: 'start',
        cursor: 'pointer',
        touchAction: 'manipulation',
        bgcolor: selected ? 'hover.control' : 'transparent',
        [HOVER]: { '&:hover': { bgcolor: selected ? 'hover.control' : 'hover.row' } },
        '&:active': { bgcolor: 'hover.control' },
        ...focusRing,
      }}
    >
      <Row component="span" gap={1.5} sx={{ minWidth: 0 }}>
        <Box component="span" sx={{ width: 26, flex: 'none' }}>
          {startsLine && <CatGlyph icon={line.icon} size={26} />}
        </Box>
        <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          {startsLine && (
            <Box component="span" sx={{ display: 'block', typography: 'bodyStrong' }}>
              {line.label}
            </Box>
          )}
          {where && (
            <Box component="span" sx={{ display: 'block', typography: 'label', color: 'text.secondary' }}>
              {capitalize(where)}
            </Box>
          )}
        </Box>
      </Row>
      <Stack component="span" align={isPhone ? 'end' : 'start'} sx={{ minWidth: 0 }}>
        {best.product.name}
        <Rate earned={best}>
          {isPhone && (
            <Box component="span" sx={{ color: 'text.primary', ...tabularNums }}>
              {worth}
            </Box>
          )}
        </Rate>
      </Stack>
      {!isPhone && (
        <Box component="span" sx={{ textAlign: 'end', ...tabularNums }}>
          {worth}
        </Box>
      )}
    </Box>
  )
}

function Comparison({ row: { line, where, ranked }, onClose }: { row: BestCardRow; onClose: () => void }) {
  const best = ranked[0]!
  return (
    <Box>
      <PanelHead label={where ? `${line.label}, ${where}` : line.label} value={best.product.name} onClose={onClose}>
        {earnedName(best)}, worth about {fmtPercent(best.centsBack)}
      </PanelHead>
      <PanelSection title="All cards">
        {ranked.map((earned) => (
          <Row key={earned.product.slug} justify="between" gap={2} sx={{ minHeight: 44, py: 0.5, typography: 'body' }}>
            <Box sx={{ minWidth: 0 }}>
              {earned.product.name}
              <Rate earned={earned} />
              {[earned.limit, earned.note].filter(Boolean).map((text) => (
                <Box key={text} sx={{ typography: 'label', color: 'text.secondary', textWrap: 'pretty' }}>
                  {text}
                </Box>
              ))}
            </Box>
            <Box sx={tabularNums}>{fmtPercent(earned.centsBack)}</Box>
          </Row>
        ))}
      </PanelSection>
    </Box>
  )
}

function PointValues() {
  return (
    <Box sx={{ '& > section': { borderTop: { md: 0 } } }}>
      <PanelSection title="What a point is worth">
        {PROGRAMS.map((program) => (
          <Row key={program} justify="between" sx={{ minHeight: 32, typography: 'body' }}>
            {POINT_NAMES[program]}
            <Box sx={tabularNums}>{POINT_CENTS[program]}¢</Box>
          </Row>
        ))}
      </PanelSection>
      <Typography variant="label" component="p" sx={{ m: 0, px: 2.5, pb: 2.5, color: 'text.secondary', textWrap: 'pretty' }}>
        These are estimates, used to compare points with cash back. Rent is left out, because paying it by card usually adds a fee.
      </Typography>
    </Box>
  )
}

export function BestCard({ cards, lines, person }: { cards: Card[]; lines: BudgetLine[]; person: Member }) {
  const { me } = useHousehold()
  const [openId, setOpenId] = useState<string | null>(null)
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const products = ownedProducts(cards.filter((c) => c.ownerId === person.id))
  const rows = bestCardRows(lines.filter((l) => l.ownerId === person.id), products, today())
  const open = rows.find((r) => r.id === openId)

  function close() {
    if (open) document.getElementById(buttonId(open.id))?.focus({ preventScroll: true })
    setOpenId(null)
  }

  if (products.length === 0) {
    return (
      <EmptyState>
        The best card for each budget line shows up once {person.id === me.id ? 'your' : `${firstName(person)}’s`} cards are connected and named.
      </EmptyState>
    )
  }

  const comparison = open ? <Comparison key={open.id} row={open} onClose={close} /> : null
  return (
    <PanelLayout
      onKeyDown={(e) => e.key === 'Escape' && open && close()}
      label={open ? 'All cards for this category' : 'How this is worked out'}
      panel={comparison ?? <PointValues />}
    >
      <Box component="section" aria-label="Best card to use" sx={{ minWidth: 0, pb: 1 }}>
        <Row justify="between" sx={{ ...listInset, pt: 2, pb: 1 }}>
          <Typography variant="panelTitle" component="h2">
            Best card to use
          </Typography>
          <Typography variant="label" sx={{ color: 'text.secondary' }}>
            Worth about
          </Typography>
        </Row>
        {rows.map((row) => (
          <LineRow
            key={row.id}
            row={row}
            isPhone={isPhone}
            selected={row === open}
            onSelect={() => setOpenId(row === open ? null : row.id)}
          />
        ))}
      </Box>
      {isPhone && <PointValues />}
      <DetailsSheet label="All cards for this category" onClose={close}>
        {isPhone ? comparison : null}
      </DetailsSheet>
    </PanelLayout>
  )
}
