import { useLayoutEffect, useRef, useState } from 'react'
import Box from '@mui/material/Box'
import { Row, Segmented, Stack } from '@/components/ui'
import { daysBetween } from '@/lib/date'
import { fmtNearDay } from '@/lib/format'
import type { BalanceTrend } from '@/lib/netWorth'
import { focusOutline, tabularNums } from '@/lib/sx'
import { radius } from '@/lib/tokens'

const EDGE = 5
const TOP = 8
const LEAST_SPREAD = 0.02
const WEEK = [0, 1, 2, 3, 4, 5, 6]

export function BalanceChart({
  trend,
  height,
  label,
  hover,
  onHover,
  onRange,
}: {
  trend: BalanceTrend
  height: number
  label: string
  hover: number | null
  onHover: (at: number | null) => void
  onRange: (range: string) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = box.current!
    const measure = () => setWidth(el.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const { days, values, end, firstWeek, range, ranges } = trend
  const first = days[0]!
  const most = Math.max(...values)
  const least = Math.min(...values)
  const spread = Math.max(most - least, Math.max(Math.abs(most), Math.abs(least)) * LEAST_SPREAD, 1)
  const middle = (most + least) / 2
  const length = Math.max(1, daysBetween(first, end))
  const xs = days.map((day) => EDGE + (daysBetween(first, day) / length) * Math.max(0, width - EDGE * 2))
  const ys = values.map((value) => height / 2 - ((value - middle) / spread) * (height - TOP * 2))
  const at = hover ?? days.length - 1

  function find(e: React.PointerEvent) {
    const x = e.clientX - box.current!.getBoundingClientRect().left
    onHover(xs.reduce((best, _, i) => (Math.abs(xs[i]! - x) < Math.abs(xs[best]! - x) ? i : best), 0))
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    onHover(Math.max(0, Math.min(days.length - 1, at + (e.key === 'ArrowLeft' ? -1 : 1))))
  }

  return (
    <Stack gap={1.5}>
      <Box ref={box} sx={{ minWidth: 0 }}>
        <Box
          component="svg"
          width={width}
          height={height}
          tabIndex={0}
          aria-label={label}
          onPointerMove={find}
          onPointerDown={find}
          onPointerLeave={() => onHover(null)}
          onBlur={() => onHover(null)}
          onKeyDown={onKeyDown}
          sx={{ display: 'block', overflow: 'visible', touchAction: 'pan-y', borderRadius: radius.inner, ...focusOutline }}
        >
          {firstWeek &&
            WEEK.map((day) => (
              <Box
                key={day}
                component="circle"
                cx={EDGE + (day / 6) * Math.max(0, width - EDGE * 2)}
                cy={height - 2}
                r={2}
                fill="currentColor"
                sx={{ color: 'text.disabled' }}
              />
            ))}
          <Box
            component="polyline"
            points={xs.map((x, i) => `${x},${ys[i]}`).join(' ')}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            sx={{ color: 'chart.spent' }}
          />
          {hover != null && (
            <Box component="line" x1={xs[at]} x2={xs[at]} y1={0} y2={height} stroke="currentColor" sx={{ color: 'text.disabled' }} />
          )}
          {days.map(
            (day, i) =>
              (firstWeek || i === at) && (
                <Box key={day} component="circle" cx={xs[i]} cy={ys[i]} r={4} fill="currentColor" stroke="white" strokeWidth={2} sx={{ color: 'chart.spent' }} />
              )
          )}
        </Box>
        <Row justify="between" sx={{ mt: 0.5, typography: 'note', color: 'text.secondary', ...tabularNums }}>
          <span>{fmtNearDay(first)}</span>
          <span>{firstWeek ? fmtNearDay(end) : 'Today'}</span>
        </Row>
      </Box>
      {ranges.length > 0 && (
        <Box component="fieldset" aria-label="How far back" sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
          <Segmented fullWidth value={range} onChange={onRange} options={ranges.map((value) => ({ value, label: value }))} />
        </Box>
      )}
    </Stack>
  )
}
