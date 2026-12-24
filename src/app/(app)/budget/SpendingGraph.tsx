'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import { Row, Stack } from '@/components/ui'
import { sumMoney } from '@/lib/budget'
import { daysElapsed, daysInMonth, type MonthSel } from '@/lib/date'
import { fmtDollars, monthName } from '@/lib/format'
import { tabularNums } from '@/lib/sx'

const W = 296
const H = 132

export function SpendingGraph({ month, dailySpend, planned }: { month: MonthSel; dailySpend: number[]; planned: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const days = daysInMonth(month)
  const today = daysElapsed(month)
  const upTo = (day: number) => sumMoney(dailySpend.slice(0, day), (amount) => amount)
  const top = Math.max(planned, upTo(today)) || 1
  const x = (day: number) => (day / days) * W
  const y = (amount: number) => H - 4 - (amount / top) * (H - 12)
  const points = Array.from({ length: today + 1 }, (_, day) => `${x(day)},${y(upTo(day))}`)
  const day = Math.min(hover ?? today, today)
  const name = monthName(month).slice(0, 3)

  return (
    <Stack gap={1}>
      <Box
        component="svg"
        viewBox={`0 0 ${W} ${H}`}
        aria-label={`${fmtDollars(upTo(today))} spent by ${name} ${Math.max(1, today)}, of ${fmtDollars(planned)} planned`}
        onPointerMove={(e: React.PointerEvent<SVGSVGElement>) => {
          const box = e.currentTarget.getBoundingClientRect()
          setHover(Math.max(0, Math.round(((e.clientX - box.left) / box.width) * days)))
        }}
        onPointerLeave={() => setHover(null)}
        sx={{ width: '100%', display: 'block', overflow: 'visible', touchAction: 'pan-y' }}
      >
        <Box component="line" x1={0} x2={W} y1={y(planned)} y2={y(planned)} sx={{ color: 'text.disabled' }} stroke="currentColor" />
        <Box component="line" x1={0} x2={W} y1={y(0)} y2={y(0)} sx={{ color: 'divider' }} stroke="currentColor" />
        <Box component="line" x1={0} x2={W} y1={y(0)} y2={y(planned)} sx={{ color: 'text.disabled' }} stroke="currentColor" strokeDasharray="2 4" />
        <Box component="polygon" points={`0,${y(0)} ${points.join(' ')} ${x(today)},${y(0)}`} sx={{ color: 'chart.spent' }} fill="currentColor" fillOpacity={0.08} />
        <Box component="polyline" points={points.join(' ')} sx={{ color: 'chart.spent' }} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
        <Box component="line" x1={x(day)} x2={x(day)} y1={y(planned)} y2={y(0)} sx={{ color: 'text.disabled' }} stroke="currentColor" />
        <Box component="circle" cx={x(day)} cy={y(upTo(day))} r={4} sx={{ color: 'chart.spent' }} fill="currentColor" stroke="white" strokeWidth={2} />
      </Box>
      <Row justify="between" sx={{ typography: 'label', color: 'text.tertiary', ...tabularNums }}>
        <span>{name} 1</span>
        <Box component="span" sx={{ color: 'text.secondary' }}>
          {fmtDollars(upTo(day))} by {name} {Math.max(1, day)}
        </Box>
        <span>
          {name} {days}
        </span>
      </Row>
    </Stack>
  )
}
