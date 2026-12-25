import Box from '@mui/material/Box'
import { Dot, Row } from '@/components/ui'
import { findProduct } from '@/lib/cardCatalog'
import { today } from '@/lib/date'
import { earnedOn, kindName, rateName, ratesOn } from '@/lib/earning'
import { capitalize, fmtNearDay } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import { Expander } from './Expander'

export function CardEarns({ design }: { design: string }) {
  const product = findProduct(design)
  if (!product) return null
  const kinds = [...new Set(ratesOn(product, today()).flatMap((r) => r.kinds))]
  const earned = kinds.map((kind) => ({ name: kindName(product, kind, today()), ...earnedOn(product, kind, today()) }))
  const levels = Map.groupBy(earned, ({ rate, limit }) => `${rate} ${limit}`)
  const changes = Map.groupBy(
    earned.filter(({ next }) => next),
    ({ next }) => `${rateName(product, next!.rate)} from ${fmtNearDay(next!.from)}`
  )

  return (
    <Expander title="What it earns" value={`Up to ${rateName(product, earned[0]!.rate)}`}>
      <Box sx={{ px: 2.5, pb: 2 }}>
        {[...levels].map(([key, items]) => (
          <Row key={key} align="baseline" gap={1.5} sx={{ py: 0.5, typography: 'body' }}>
            <Box sx={{ width: 28, flex: 'none', typography: 'bodyStrong', ...tabularNums }}>{rateName(product, items[0]!.rate)}</Box>
            <Box sx={{ minWidth: 0, textWrap: 'pretty' }}>
              {capitalize(items.map(({ name }) => name).join(', '))}
              {items[0]!.limit && <Box sx={{ typography: 'label', color: 'text.secondary' }}>{items[0]!.limit}</Box>}
            </Box>
          </Row>
        ))}
        {[...changes].map(([change, items]) => (
          <Row key={change} align="start" gap={1} sx={{ mt: 1, typography: 'label', color: 'text.secondary' }}>
            <Box sx={{ pt: 0.5 }}>
              <Dot size={6} color="chart.warning" />
            </Box>
            {capitalize(items.map(({ name }) => name).join(' and '))}: {change}
          </Row>
        ))}
      </Box>
    </Expander>
  )
}
