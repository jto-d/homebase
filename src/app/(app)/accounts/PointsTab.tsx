import { useRef, useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import { EmptyState, ExitList, Row, Stack } from '@/components/ui'
import type { Member } from '@/components/MemberAvatar'
import { monthOf, today } from '@/lib/date'
import { fmtNearDay, fmtPoints } from '@/lib/format'
import { firstName } from '@/lib/members'
import { balanceNow, totalPoints, type Points, type PointsProgram, type Redemption } from '@/lib/points'
import { HOVER, tabularNums, truncate } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import { useHeld } from '@/lib/useHeld'
import { useHousehold } from '../HouseholdContext'
import { focusRing } from '../navItems'
import { PanelLayout } from '../PanelLayout'
import { PanelSection } from '../PanelSection'
import { PayerAvatar } from '../transactions/PayerAvatar'
import { BalanceDialog, RedemptionDialog } from './PointsDialogs'
import type { PointsEdits } from './pointsEdits'

const yearOf = ({ day }: Redemption) => monthOf(day).year

function RedemptionRow({ redemption, program, onEdit }: { redemption: Redemption; program: PointsProgram; onEdit: () => void }) {
  const { partner } = useHousehold()
  return (
    <Box
      component="button"
      type="button"
      onClick={onEdit}
      sx={{
        display: 'grid',
        gridTemplateColumns: `${partner ? '26px ' : ''}minmax(0, 1fr) auto`,
        alignItems: 'center',
        columnGap: 1,
        width: 'calc(100% - 16px)',
        mx: 1,
        px: 1.5,
        minHeight: 52,
        border: 0,
        borderRadius: radius.inner,
        bgcolor: 'transparent',
        fontFamily: 'inherit',
        typography: 'body',
        color: 'text.primary',
        textAlign: 'start',
        cursor: 'pointer',
        touchAction: 'manipulation',
        [HOVER]: { '&:hover': { bgcolor: 'hover.row' } },
        '&:active': { bgcolor: 'hover.control' },
        ...focusRing,
        ...tabularNums,
      }}
    >
      {partner && <PayerAvatar ownerId={program.ownerId} />}
      <Box component="span" sx={{ minWidth: 0 }}>
        <Box component="span" title={redemption.what} sx={{ display: 'block', ...truncate }}>
          {redemption.what}
        </Box>
        <Box component="span" sx={{ display: 'block', typography: 'label', color: 'text.secondary', ...truncate }}>
          {fmtNearDay(redemption.day)}, {program.name}
        </Box>
      </Box>
      <span>{fmtPoints(redemption.points)}</span>
    </Box>
  )
}

function ProgramRow({ program, balance, onSave }: { program: PointsProgram; balance: number | null; onSave: PointsEdits['onBalance'] }) {
  const { partner } = useHousehold()
  const [open, setOpen] = useState(false)
  const [shown, forget] = useHeld(open || null)
  const label = balance === null ? 'Add balance' : 'Update'
  const typed = program.typedOn ? `typed ${fmtNearDay(program.typedOn)}` : 'date unknown'
  return (
    <Row gap={1} sx={{ py: 0.5, typography: 'body', ...tabularNums }}>
      {partner && <PayerAvatar ownerId={program.ownerId} />}
      <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        {program.name}
        <Box sx={{ typography: 'label', color: 'text.secondary' }}>
          {balance === null ? 'No balance yet' : `${fmtPoints(balance)}, ${typed}`}
        </Box>
      </Box>
      <Button
        size="small"
        aria-label={`${label}, ${program.name}`}
        onClick={() => setOpen(true)}
        sx={{ flex: 'none', minWidth: 0, px: 1, mr: -1 }}
      >
        {label}
      </Button>
      {shown && <BalanceDialog open={open} program={program} onClose={() => setOpen(false)} onExited={forget} onSave={onSave} />}
    </Row>
  )
}

export function PointsTab({ points, person, edits }: { points: Points; person: Member | undefined; edits: PointsEdits }) {
  const { me, partner } = useHousehold()
  const [editing, setEditing] = useState<{ old?: Redemption } | null>(null)
  const [form, forget] = useHeld(editing)
  const list = useRef<HTMLDivElement>(null)
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))

  const programs = points.programs.filter((p) => !person || p.ownerId === person.id)
  const redemptions = points.redemptions.filter((r) => programs.some((p) => p.id === r.programId))
  const years = [...new Set(redemptions.map(yearOf))]
  const usedIn = (year: number) => redemptions.filter((r) => yearOf(r) === year)

  if (programs.length === 0) {
    const whose = person && person.id !== me.id ? `${firstName(person)}’s` : person || !partner ? 'your' : 'these'
    return (
      <EmptyState>Points show up once {whose} cards that earn them are connected and named.</EmptyState>
    )
  }

  const balances = (
    <Box sx={{ '& > section': { borderTop: { md: 0 } } }}>
      <PanelSection title="Left to use">
        {programs.map((p) => (
          <ProgramRow key={p.id} program={p} balance={balanceNow(p, points.redemptions)} onSave={edits.onBalance} />
        ))}
      </PanelSection>
    </Box>
  )

  return (
    <PanelLayout label="Left to use" panel={balances}>
      <Box ref={list} tabIndex={-1} sx={{ minWidth: 0, pb: 1, outline: 'none' }}>
        <Row justify="between" align="start" gap={2} sx={{ px: 2.5, py: 2.5 }}>
          <Stack gap={0.75}>
            <Typography variant="body" component="h2" sx={{ m: 0, color: 'text.secondary' }}>
              Points used
            </Typography>
            <Typography variant="statXl">{fmtPoints(totalPoints(redemptions))}</Typography>
            <Typography variant="body" sx={{ color: 'text.secondary', ...tabularNums }}>
              {fmtPoints(totalPoints(usedIn(monthOf(today()).year)))} this year
            </Typography>
          </Stack>
          <Button variant="contained" size="small" onClick={() => setEditing({})} sx={{ flex: 'none' }}>
            Log redemption
          </Button>
        </Row>
        <ExitList key={person?.id} grow>
          {redemptions.length === 0 && (
            <Typography key="empty" variant="body" sx={{ px: 2.5, py: 2.5, borderTop: '1px solid', borderColor: 'divider', color: 'text.secondary' }}>
              When you book something with points, log it here.
            </Typography>
          )}
          {years.map((year) => (
            <Box key={year} component="section" aria-label={`${year}`} sx={{ py: 1, borderTop: '1px solid', borderColor: 'divider' }}>
              <Row justify="between" sx={{ px: 2.5, minHeight: 40, typography: 'bodyStrong', ...tabularNums }}>
                {year}
                <span>{fmtPoints(totalPoints(usedIn(year)))}</span>
              </Row>
              <ExitList grow>
                {usedIn(year).map((r) => (
                  <RedemptionRow
                    key={r.id}
                    redemption={r}
                    program={programs.find((p) => p.id === r.programId)!}
                    onEdit={() => setEditing({ old: r })}
                  />
                ))}
              </ExitList>
            </Box>
          ))}
        </ExitList>
      </Box>
      {isPhone && balances}
      {form && (
        <RedemptionDialog
          key={form.old?.id ?? 'new'}
          open={editing !== null}
          programs={programs}
          old={form.old}
          onClose={() => setEditing(null)}
          onExited={forget}
          onSave={edits.onSave}
          onDelete={(redemption) => {
            edits.onDelete(redemption)
            setTimeout(() => list.current?.focus({ preventScroll: true }))
          }}
        />
      )}
    </PanelLayout>
  )
}
