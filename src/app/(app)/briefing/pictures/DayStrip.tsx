import Box from '@mui/material/Box'
import { Row, Stack } from '@/components/ui'
import { addDays, dayOf } from '@/lib/date'
import { fmtDay, weekdayName } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import { Caption, Picture } from './Picture'

const WEEK = [0, 1, 2, 3, 4, 5, 6]

export function DayStrip({ from, day }: { from: string; day: string }) {
  return (
    <Picture label={`${weekdayName(day)}, ${fmtDay(day)}.`}>
      <Row>
        {WEEK.map((i) => addDays(from, i)).map((d) => (
          <Stack key={d} align="center" gap={0.5} sx={{ flex: 1 }}>
            <Caption>{weekdayName(d)[0]}</Caption>
            <Box
              sx={{
                width: 28,
                height: 28,
                display: 'grid',
                placeItems: 'center',
                borderRadius: radius.pill,
                border: '1px solid',
                borderColor: d === day ? 'chart.spent' : d === from ? 'outline' : 'transparent',
                bgcolor: d === day ? 'chart.spent' : 'transparent',
                color: d === day ? 'primary.contrastText' : d === from ? 'text.primary' : 'text.secondary',
                typography: 'label',
                ...tabularNums,
              }}
            >
              {dayOf(d)}
            </Box>
          </Stack>
        ))}
      </Row>
    </Picture>
  )
}
