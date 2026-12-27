import Link from 'next/link'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/Add'
import CloseIcon from '@mui/icons-material/Close'
import { EditableMoney, ExitList, Row, Stack } from '@/components/ui'
import { roundCents, sumMoney, type BudgetTotals, type BudgetTreeNode } from '@/lib/budget'
import { isOver, leavesOf, leftOf, story, type Closing } from '@/lib/closing'
import { currentMonth, daysElapsed, daysInMonth, monthOrdinal, type MonthSel } from '@/lib/date'
import { fmtDollars, fmtNet, monthName, plural } from '@/lib/format'
import type { SubscriptionData } from '@/lib/subscriptions'
import { tabularNums } from '@/lib/sx'
import { icon, radius } from '@/lib/tokens'
import { focusRing } from '../navItems'
import { PanelSection } from '../PanelSection'
import { Key } from './Key'
import { Name } from './Name'
import { OverUnderBars } from './OverUnderBars'
import { SpendingGraph } from './SpendingGraph'
import { SubscriptionsLine } from './SubscriptionsLine'

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Row justify="between" gap={2} sx={{ minHeight: 28, typography: 'body', ...tabularNums }}>
      <Box component="span" sx={{ color: 'text.secondary', minWidth: 0 }}>
        {label}
      </Box>
      {children}
    </Row>
  )
}

function Sum({ label, value, strong, red }: { label: string; value: number; strong?: boolean; red?: boolean }) {
  return (
    <Row justify="between" gap={2} sx={{ minHeight: 28, typography: 'body', ...tabularNums }}>
      <Box component="span" sx={{ color: strong ? 'text.primary' : 'text.secondary' }}>
        {label}
      </Box>
      <Box component="span" sx={{ color: red ? 'error.main' : 'text.primary', fontWeight: strong ? 600 : 500 }}>
        {fmtNet(value)}
      </Box>
    </Row>
  )
}

const rule = { borderTop: '1px solid', borderColor: 'divider', mt: 0.5, pt: 0.5 }

function Sums({ close, monthOver }: { close: Closing; monthOver: boolean }) {
  return (
    <Box>
      <Sum label="Planned" value={close.planned} />
      <Sum label="Spent" value={-close.spent} />
      <Box sx={rule}>
        <Sum strong red={monthOver} label={monthOver ? 'Over' : 'Under'} value={close.result} />
      </Box>
      {close.unbudgeted !== 0 && <Sum label={close.unbudgeted < 0 ? 'Planned over income' : 'Unbudgeted income'} value={close.unbudgeted} />}
      {close.cut > 0 && <Sum label="Taken from savings" value={close.cut} />}
      {close.existing > 0 && <Sum label="From existing money" value={close.existing} />}
      <Box sx={rule}>
        <Sum strong label="Left over for savings" value={close.leftover} />
      </Box>
    </Box>
  )
}

function Outcome({ close, briefingHref, onSettle }: { close: Closing; briefingHref: string; onSettle: () => void }) {
  return (
    <Stack align="start" gap={1.5} sx={{ pt: 1 }}>
      <Typography variant="body" sx={{ textWrap: 'pretty', ...tabularNums }}>
        {story(close)}
      </Typography>
      {close.waiting.count > 0 ? (
        <Button component={Link} href={briefingHref} variant="outlined" size="small" sx={{ flex: 'none' }}>
          Review {plural(close.waiting.count, 'charge')}
        </Button>
      ) : (
        close.moves.length > 0 && (
          <Button variant="contained" size="small" onClick={onSettle} sx={{ flex: 'none' }}>
            Mark as moved
          </Button>
        )
      )}
    </Stack>
  )
}

function pace(month: MonthSel, left: number, waitingCount: number): string {
  const ahead = monthOrdinal(month) - monthOrdinal(currentMonth())
  if (ahead < 0) return waitingCount > 0 ? 'So far' : 'Month ended'
  if (ahead > 0) return 'Not started'
  const daysLeft = daysInMonth(month) - daysElapsed(month) + 1
  const days = `${plural(daysLeft, 'day')} to go`
  return left > 0 ? `${days}, ${fmtDollars(left / daysLeft)} a day` : days
}

const plannedSpending = ({ budgeted, savings }: BudgetTotals) => roundCents(budgeted - savings)
const hasSpending = (totals: BudgetTotals) => plannedSpending(totals) > 0 || totals.spendingRemaining < 0
const hasEnded = (month: MonthSel) => monthOrdinal(month) < monthOrdinal(currentMonth())

interface PanelProps {
  month: MonthSel
  totals: BudgetTotals
  subscriptions: SubscriptionData
  ownerId: string
}

export function MonthSummary({
  month,
  roots,
  totals,
  monthOver,
  close,
  waitingCount,
  dailySpend,
  subscriptions,
  ownerId,
  briefingHref,
  summaryRef,
  notices,
  onSettle,
}: PanelProps & {
  roots: BudgetTreeNode[]
  monthOver: boolean
  close: Closing | null
  waitingCount: number
  dailySpend: number[]
  briefingHref: string
  summaryRef: React.Ref<HTMLDivElement>
  notices?: React.ReactNode
  onSettle: () => void
}) {
  const left = totals.spendingRemaining
  const planned = plannedSpending(totals)
  const ended = hasEnded(month)
  const overs = roots.flatMap(leavesOf).filter(isOver)
  const overBy = -sumMoney(overs, leftOf)

  return (
    <>
      <Stack ref={summaryRef} tabIndex={-1} gap={0.75} sx={{ px: 2.5, py: 2.5, ...focusRing }}>
        <Typography variant="body" sx={{ color: 'text.secondary' }}>
          {monthOver ? 'Over budget' : ended ? 'Under budget' : 'Left to spend'}
        </Typography>
        <Typography variant="statXl" sx={{ color: monthOver ? 'error.main' : 'text.primary' }}>
          {fmtDollars(left)}
        </Typography>
        <Typography variant="body" sx={{ color: 'text.secondary', ...tabularNums }}>
          {pace(month, left, waitingCount)}
        </Typography>
        {close ? (
          <Outcome close={close} briefingHref={briefingHref} onSettle={onSettle} />
        ) : (
          overs.length > 0 && (
            <Typography variant="body" sx={{ pt: 1, color: 'text.secondary', textWrap: 'pretty', ...tabularNums }}>
              {plural(overs.length, 'line')} {overs.length === 1 ? 'is' : 'are'} {fmtDollars(overBy)} over{monthOver ? '.' : ', covered by the rest.'}
            </Typography>
          )
        )}
      </Stack>
      {notices}
      {!totals.empty && (
        <PanelSection title="Over and under">
          <OverUnderBars roots={roots} monthOver={monthOver} overBy={overBy} slack={roundCents(left + overBy)} />
        </PanelSection>
      )}
      {close ? (
        <PanelSection title={`How ${monthName(month)} closed`}>
          <Sums close={close} monthOver={monthOver} />
        </PanelSection>
      ) : (
        hasSpending(totals) && (
          <PanelSection title="Spending">
            <Row gap={3} sx={{ pb: 1.5 }}>
              <Key color="text.disabled" name="Planned" value={planned} />
              <Key color="chart.spent" name="Spent" value={roundCents(planned - left)} />
            </Row>
            <SpendingGraph month={month} dailySpend={dailySpend} planned={planned} />
            {!ended && <SubscriptionsLine data={subscriptions} month={month} ownerId={ownerId} />}
          </PanelSection>
        )
      )}
    </>
  )
}

export function MonthPlan({
  month,
  totals,
  subscriptions,
  ownerId,
  income,
  adding,
  naming,
  onNaming,
  onAddIncome,
  onRenameIncome,
  onSetIncome,
  onRemoveIncome,
}: PanelProps & {
  income: { id: string; label: string; amount: number }[]
  adding: boolean
  naming: string | null
  onNaming: () => void
  onAddIncome: () => void
  onRenameIncome: (id: string, label: string) => void
  onSetIncome: (id: string, amount: number) => void
  onRemoveIncome: (source: { id: string; label: string; amount: number }) => void
}) {
  return (
    <>
      <PanelSection
        title="Income"
        action={
          <IconButton size="small" aria-label="Add income" disabled={adding} onClick={onAddIncome} sx={{ width: 28, height: 28, mr: -0.75, borderRadius: radius.inner }}>
            <AddIcon sx={{ fontSize: icon.md }} />
          </IconButton>
        }
      >
        <Box>
          <ExitList key={ownerId}>
            {income.map((source) => (
              <Row key={source.id} justify="between" gap={1} sx={{ minHeight: 28 }}>
                <Name startNaming={naming === source.id} onNaming={onNaming} value={source.label} onChange={(v) => onRenameIncome(source.id, v)} />
                <Row sx={{ mr: -1 }}>
                  <IconButton
                    size="small"
                    aria-label={`Remove ${source.label}`}
                    onClick={() => onRemoveIncome(source)}
                    sx={{ width: 28, height: 28, borderRadius: radius.inner, color: 'text.tertiary' }}
                  >
                    <CloseIcon sx={{ fontSize: icon.sm }} />
                  </IconButton>
                  <EditableMoney label={source.label} value={source.amount} onChange={(v) => onSetIncome(source.id, v)} size={13} />
                </Row>
              </Row>
            ))}
          </ExitList>
        </Box>
        {income.length === 0 && (
          <Typography variant="body" sx={{ color: 'text.tertiary' }}>
            No income yet
          </Typography>
        )}
      </PanelSection>
      <PanelSection title="Plan">
        <Fact label="Spending">{fmtDollars(plannedSpending(totals))}</Fact>
        <Fact label="Savings">{fmtDollars(totals.savings)}</Fact>
        {totals.income > 0 && (
          <Fact label={totals.surplus < 0 ? 'Planned over income' : 'Unbudgeted income'}>
            <Box component="span" sx={{ color: totals.surplus < 0 ? 'error.main' : 'text.primary' }}>
              {fmtDollars(totals.surplus)}
            </Box>
          </Fact>
        )}
        {!hasEnded(month) && !hasSpending(totals) && <SubscriptionsLine data={subscriptions} month={month} ownerId={ownerId} />}
      </PanelSection>
    </>
  )
}
