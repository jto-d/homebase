import Box from '@mui/material/Box'
import { Row } from '@/components/ui'
import { radius } from '@/lib/tokens'
import { Amount, Caption, Picture } from './Picture'

interface Stop {
  title?: string
  caption: string
}

const end = { width: 10, height: 10, flex: 'none', borderRadius: radius.pill, border: '2px solid', borderColor: 'chart.spent' }

export function Trip({ from, to, waiting = false }: { from: Stop; to: Stop; waiting?: boolean }) {
  const words = ({ title, caption }: Stop) => [caption, title].filter(Boolean).join(', ')
  return (
    <Picture label={`${words(from)}. ${words(to)}.`}>
      <Row>
        <Box sx={{ ...end, bgcolor: 'chart.spent' }} />
        <Box sx={{ flex: 1, borderTop: waiting ? '2px dotted' : '2px solid', borderColor: 'text.disabled' }} />
        <Box sx={{ ...end, bgcolor: waiting ? 'transparent' : 'chart.spent' }} />
      </Row>
      <Row justify="between" gap={1} sx={{ pt: 0.75 }}>
        <Box>
          {from.title && <Amount>{from.title}</Amount>}
          <Caption>{from.caption}</Caption>
        </Box>
        <Box sx={{ textAlign: 'right' }}>
          {to.title && <Amount>{to.title}</Amount>}
          <Caption>{to.caption}</Caption>
        </Box>
      </Row>
    </Picture>
  )
}
