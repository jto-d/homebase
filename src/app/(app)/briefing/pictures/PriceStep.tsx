import Box from '@mui/material/Box'
import { Row } from '@/components/ui'
import { addMonths, monthOf } from '@/lib/date'
import { fmtShortMoney, monthName } from '@/lib/format'
import { Amount, Caption, Picture } from './Picture'

export function PriceStep({ day, was, now, same }: { day: string; was: number; now: number; same: number }) {
  const month = monthOf(day)
  const short = (back: number) => monthName(addMonths(month, -back)).slice(0, 3)
  const last = `${100 / (same + 1)}%`
  return (
    <Picture label={`${fmtShortMoney(was)} a month for ${same} months, now ${fmtShortMoney(now)}.`}>
      <Row align="stretch" sx={{ height: 64 }}>
        <Row align="end" sx={{ flex: 1, borderBottom: '2px solid', borderColor: 'text.disabled', pb: 0.5 }}>
          <Caption>{fmtShortMoney(was)}</Caption>
        </Row>
        <Box sx={{ width: last, mt: 3.5, borderTop: '2px solid', borderLeft: '2px solid', borderColor: 'chart.spent', position: 'relative' }}>
          <Box sx={{ position: 'absolute', right: 0, bottom: '100%', pb: 0.5 }}>
            <Amount>{fmtShortMoney(now)}</Amount>
          </Box>
        </Box>
      </Row>
      <Row justify="between" sx={{ pt: 0.5 }}>
        <Caption>{short(same)}</Caption>
        <Caption>{short(0)}</Caption>
      </Row>
    </Picture>
  )
}
