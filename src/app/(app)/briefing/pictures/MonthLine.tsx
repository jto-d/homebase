import { useId, useLayoutEffect, useRef, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { Stack } from '@/components/ui'
import { daysInMonth, isoDay, monthRange, addDays, type MonthSel } from '@/lib/date'
import { fmtDay, fmtDollars } from '@/lib/format'
import { focusOutline, tabularNums } from '@/lib/sx'
import { radius, shadow } from '@/lib/tokens'
import { Amount, Caption } from './Picture'

const HEIGHT = 190
const AXIS = 22
const HEADROOM = 1.16
const LABEL = 22
const LABEL_WIDTH = 84
const TIP_WIDTH = 124

export function MonthLine({
  month,
  daily,
  planned,
  end,
  isOver,
}: {
  month: MonthSel
  daily: readonly number[]
  planned: number
  end: number | null
  isOver: boolean
}) {
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [hover, setHover] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el = box.current!
    const measure = () => setWidth(el.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const length = daysInMonth(month)
  const now = daily.length
  const totals = daily.reduce<number[]>((sums, amount) => [...sums, (sums.at(-1) ?? 0) + amount], [])
  const spent = totals.at(-1) ?? 0
  const base = HEIGHT - AXIS
  const top = Math.max(planned, end ?? 0, spent) * HEADROOM
  const x = (day: number) => ((day - 0.5) / length) * width
  const y = (amount: number) => base - (amount / top) * base
  const planY = y(planned)
  const line = totals.map((total, i) => `${i === 0 ? 'M' : 'L'}${x(i + 1)} ${y(total)}`).join('')
  const area = `${line}L${x(now)} ${base}L${x(1)} ${base}Z`
  const endsOver = end != null && end > planned
  const besideDot = y(spent) - LABEL < planY + 2
  const isEarly = now / length < 0.3
  const climb = end == null || !isEarly ? 0 : ((y(spent) - y(end)) * LABEL_WIDTH) / Math.max(1, x(length) - x(now))
  const dayAt = (day: number) => fmtDay(addDays(isoDay(monthRange(month).gte), day - 1))
  const parts = [
    { key: 'under', color: 'chart.spent', from: planY, height: HEIGHT },
    { key: 'over', color: 'chart.over', from: -HEIGHT, height: planY + HEIGHT },
  ]

  function find(e: React.PointerEvent) {
    const { left } = box.current!.getBoundingClientRect()
    setHover(Math.max(1, Math.min(now, Math.ceil(((e.clientX - left) / width) * length))))
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    setHover(Math.max(1, Math.min(now, (hover ?? now) + (e.key === 'ArrowLeft' ? -1 : 1))))
  }

  const tipLeft = hover == null ? 0 : x(hover) > width / 2 ? x(hover) - TIP_WIDTH - 10 : x(hover) + 10

  return (
    <Box ref={box} sx={{ position: 'relative', height: HEIGHT, ...tabularNums }}>
      {width > 0 && (
        <>
          <Box
            component="svg"
            width={width}
            height={HEIGHT}
            tabIndex={0}
            aria-label={`${fmtDollars(spent)} spent of ${fmtDollars(planned)} planned, by day ${now} of ${length}.${end == null ? '' : ` Heading for about ${fmtDollars(end)}.`}`}
            onPointerMove={find}
            onPointerDown={find}
            onPointerLeave={() => setHover(null)}
            onBlur={() => setHover(null)}
            onKeyDown={onKeyDown}
            sx={{ display: 'block', overflow: 'visible', touchAction: 'pan-y', borderRadius: radius.inner, ...focusOutline }}
          >
            <defs>
              {parts.map(({ key, from, height }) => (
                <clipPath key={key} id={`${id}${key}`}>
                  <rect x={-8} y={from} width={width + 16} height={height} />
                </clipPath>
              ))}
            </defs>
            <Box component="line" x1={0} x2={width} y1={base} y2={base} stroke="currentColor" sx={{ color: 'divider' }} />
            <Box component="line" x1={0} x2={width} y1={planY} y2={planY} stroke="currentColor" sx={{ color: 'text.disabled' }} />
            {parts.map(({ key, color }) => (
              <Box key={key} component="g" clipPath={`url(#${id}${key})`} fill="none" stroke="currentColor" sx={{ color }}>
                <path d={area} fill="currentColor" stroke="none" opacity={0.09} />
                {end != null && (
                  <path d={`M${x(now)} ${y(spent)}L${x(length)} ${y(end)}`} strokeWidth={2} strokeDasharray="2 5" strokeLinecap="round" />
                )}
                <path d={line} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              </Box>
            ))}
            {hover != null && (
              <Box component="line" x1={x(hover)} x2={x(hover)} y1={0} y2={base} stroke="currentColor" sx={{ color: 'text.disabled' }} />
            )}
            <Box
              component="circle"
              cx={x(hover ?? now)}
              cy={y(totals[(hover ?? now) - 1] ?? 0)}
              r={4.5}
              fill="currentColor"
              stroke="white"
              strokeWidth={2}
              sx={{ color: isOver && hover == null ? 'chart.over' : 'chart.spent' }}
            />
            {end != null && now < length && (
              <Box component="circle" cx={x(length)} cy={y(end)} r={4} fill="white" stroke="currentColor" strokeWidth={2} sx={{ color: endsOver ? 'chart.over' : 'chart.spent' }} />
            )}
          </Box>
          <Box aria-hidden sx={{ pointerEvents: 'none', whiteSpace: 'nowrap', '& > *': { position: 'absolute' } }}>
            <Box sx={{ left: 0, top: planY - 18 }}>
              <Caption>{fmtDollars(planned)} planned</Caption>
            </Box>
            {hover == null && (
              <Typography
                variant="label"
                sx={
                  besideDot
                    ? { top: planY + 8, ...(now / length > 0.8 ? { right: width - x(now) + 10 } : { left: x(now) + 10 }) }
                    : { top: y(spent) - climb - LABEL, ...(isEarly ? { left: x(now) } : { right: width - x(now) + 10 }) }
                }
              >
                {fmtDollars(spent)} so far
              </Typography>
            )}
            {end != null && now < length && (
              <Typography variant="note" sx={{ right: 0, top: endsOver ? y(end) - LABEL : planY - 18, color: endsOver ? 'error.main' : 'text.secondary' }}>
                Heading for about {fmtDollars(Math.round(end / 10) * 10)}
              </Typography>
            )}
            {[1, 8, 15, 22, length].map((day) => (
              <Box key={day} sx={{ left: x(day), bottom: 0, transform: 'translateX(-50%)' }}>
                <Caption>{day}</Caption>
              </Box>
            ))}
            {hover != null && (
              <Stack sx={{ top: 0, left: tipLeft, width: TIP_WIDTH, px: 1.25, py: 1, bgcolor: 'background.paper', borderRadius: radius.control, boxShadow: shadow.floating }}>
                <Caption>{dayAt(hover)}</Caption>
                <Amount>{fmtDollars(daily[hover - 1] ?? 0)}</Amount>
                <Caption>{fmtDollars(totals[hover - 1] ?? 0)} so far</Caption>
              </Stack>
            )}
          </Box>
        </>
      )}
    </Box>
  )
}
