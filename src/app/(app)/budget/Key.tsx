import Box from '@mui/material/Box'
import { Dot, Row } from '@/components/ui'
import { fmtDollars } from '@/lib/format'
import { tabularNums } from '@/lib/sx'

export function Key({ color, name, value }: { color: string; name: string; value: number }) {
  return (
    <Row gap={0.75} sx={{ typography: 'label', ...tabularNums }}>
      <Dot size={8} color={color} />
      <Box component="span" sx={{ color: 'text.secondary' }}>
        {name}
      </Box>
      {fmtDollars(value)}
    </Row>
  )
}
