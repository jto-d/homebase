import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { PanelSection } from '@/app/(app)/PanelSection'
import { PanelHead } from '@/app/(app)/accounts/PanelHead'
import { Dot, Row, Stack } from '@/components/ui'
import { tabularNums } from '@/lib/sx'
import { LEFT_OUT, oneDecimal, rank, rateText, worthText, type Use, type Values } from './data'

export interface VariantProps { person: string; values: Values; in2027: boolean; isPhone: boolean }

export function Ranking({ person, use, values, in2027, onClose }: Omit<VariantProps, 'isPhone'> & { use: Use; onClose: () => void }) {
  const ranked = rank(person, use.kind, values, in2027)
  const best = ranked[0]!
  return (
    <Box>
      <PanelHead label={use.where ? `${use.line}, ${use.where}` : use.line} value={best.card.name} onClose={onClose}>
        {rateText(best)}, worth about {worthText(best.worth)}
      </PanelHead>
      {best.dropsTo && (
        <Row gap={1} align="start" sx={{ px: 2.5, pb: 2.5, mt: -0.5, typography: 'body' }}>
          <Box sx={{ pt: 0.75 }}><Dot size={6} color="chart.warning" /></Box>
          <span>Drops to {best.dropsTo}x on January 1.</span>
        </Row>
      )}
      <PanelSection title="All cards">
        {ranked.map((r) => (
          <Row key={r.card.id} justify="between" gap={2} sx={{ minHeight: 44, typography: 'body' }}>
            <Box sx={{ minWidth: 0 }}>
              {r.card.name}
              <Box sx={{ typography: 'label', color: 'text.secondary' }}>{rateText(r)}</Box>
            </Box>
            <Box sx={tabularNums}>{worthText(r.worth)}</Box>
          </Row>
        ))}
      </PanelSection>
    </Box>
  )
}

export function Basis({ values }: { values: Values }) {
  const rows = [['Chase points', values.chase], ['United miles', values.united], ['Aeroplan points', values.aeroplan]] as const
  return (
    <>
      <PanelSection title="What a point is worth">
        {rows.map(([label, cents]) => (
          <Row key={label} justify="between" sx={{ minHeight: 32, typography: 'body' }}>
            {label}
            <Box sx={tabularNums}>{oneDecimal(cents)}¢</Box>
          </Row>
        ))}
      </PanelSection>
      <Stack sx={{ px: 2.5, pb: 2.5 }}>
        <Typography variant="label" sx={{ color: 'text.secondary', textWrap: 'pretty' }}>
          These are estimates, used to compare points with cash back. {LEFT_OUT}
        </Typography>
      </Stack>
    </>
  )
}
