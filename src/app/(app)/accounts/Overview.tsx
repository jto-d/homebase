import { useState } from 'react'
import Typography from '@mui/material/Typography'
import { Stack } from '@/components/ui'
import { today } from '@/lib/date'
import { fmtNearDay, fmtNet } from '@/lib/format'
import { balanceTrend, type BalanceHistory } from '@/lib/netWorth'
import { tabularNums } from '@/lib/sx'
import type { Account } from '@/server/accounts'
import { PanelSection } from '../PanelSection'
import { groupByKind, totalOf } from './accounts'
import { BalanceChart } from './BalanceChart'
import { Bars } from './Bars'
import { Expander } from './Expander'
import { PanelHead } from './PanelHead'
import { changeWords, smoothedNote } from './trendWords'

export interface RangeChoice {
  range: string
  onRange: (range: string) => void
}

export function NetWorth({
  accounts,
  history,
  parts,
  range,
  onRange,
}: RangeChoice & { accounts: Account[]; history: BalanceHistory; parts: boolean }) {
  const [hovered, setHover] = useState<number | null>(null)
  const trend = balanceTrend(history, accounts, today(), range)
  const hover = hovered != null && hovered < trend.days.length ? hovered : null
  const total = totalOf(accounts)
  const change = trend.span === 0 ? 'First saved today' : changeWords(trend)
  const day = hover == null ? null : trend.days[hover]!
  const note = trend.firstWeek
    ? `Balances are saved from ${fmtNearDay(trend.days[0]!)} on, so this fills in day by day.`
    : smoothedNote(trend)

  return (
    <>
      <PanelHead label="Net worth" value={fmtNet(hover == null ? total : trend.values[hover]!)}>
        {day == null ? change : day === today() ? 'Today' : `On ${fmtNearDay(day)}`}
      </PanelHead>
      <Stack gap={1.5} sx={{ px: 2.5, pb: 2.5, mt: -0.5 }}>
        <BalanceChart
          trend={trend}
          height={112}
          label={`Net worth ${fmtNet(total)}. ${change}.`}
          hover={hover}
          onHover={setHover}
          onRange={onRange}
        />
        {note && (
          <Typography variant="label" sx={{ color: 'text.secondary', textWrap: 'pretty', overflowWrap: 'anywhere', ...tabularNums }}>
            {note}
          </Typography>
        )}
      </Stack>
      {parts && (
        <PanelSection title="What it’s made of">
          <Bars rows={groupByKind(accounts).map((g) => ({ label: g.kind === 'credit' ? 'Cards' : g.label, value: totalOf(g.items) }))} />
        </PanelSection>
      )}
    </>
  )
}

export function AccountTrend({
  account,
  history,
  folded,
  range,
  onRange,
}: RangeChoice & { account: Account; history: BalanceHistory; folded: boolean }) {
  const [hovered, setHover] = useState<number | null>(null)
  const own = { ...history, accounts: history.accounts.filter((a) => a.id === account.id) }
  const trend = balanceTrend(own, [account], today(), range)
  if (trend.span === 0) return null
  const hover = hovered != null && hovered < trend.days.length ? hovered : null
  const day = hover == null ? null : trend.days[hover]!
  const change = changeWords(trend)

  const chart = (
    <PanelSection title={day == null ? change : `${fmtNet(trend.values[hover!]!)} ${day === today() ? 'today' : `on ${fmtNearDay(day)}`}`}>
      <BalanceChart trend={trend} height={72} label={`${account.name}. ${change}.`} hover={hover} onHover={setHover} onRange={onRange} />
    </PanelSection>
  )
  return folded ? <Expander title="Balance over time">{chart}</Expander> : chart
}
