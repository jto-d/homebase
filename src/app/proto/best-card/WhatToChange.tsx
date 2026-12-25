import { useState } from 'react'
import Box from '@mui/material/Box'
import Collapse from '@mui/material/Collapse'
import Typography from '@mui/material/Typography'
import { focusRing } from '@/app/(app)/navItems'
import { CatGlyph, Chevron, ListRow, Row, SurfaceCard } from '@/components/ui'
import { HOVER, tabularNums } from '@/lib/sx'
import { rateText, switches, worthText } from './data'
import type { VariantProps } from './parts'

const SMALLEST = 5

export function WhatToChange({ person, values }: VariantProps) {
  const [showRest, setShowRest] = useState(false)
  const all = switches(person, values)
  const changes = all.filter((s) => s.yearly >= SMALLEST).toSorted((a, b) => b.yearly - a.yearly)
  const fine = all.filter((s) => s.yearly < SMALLEST)
  const total = Math.round(changes.reduce((sum, s) => sum + s.yearly, 0))
  return (
    <SurfaceCard sx={{ maxWidth: 680 }}>
      <Box component="section" aria-label="Cards to switch">
        <Box sx={{ px: 2.5, py: 2.5 }}>
          <Typography variant="title" component="h2" sx={{ m: 0, textWrap: 'balance' }}>
            {changes.length === 0 ? 'You’re already using the best cards' : `Switching cards on ${changes.length === 1 ? 'one thing' : `${changes.length} things`} is worth about $${total} a year`}
          </Typography>
          <Typography variant="paragraph" sx={{ mt: 0.5, color: 'text.secondary', textWrap: 'pretty' }}>
            Based on the cards you paid with in the last 90 days and the rates from January 1.
          </Typography>
        </Box>
        {changes.map(({ use, best, current, yearly }) => (
          <Box key={use.kind} sx={{ borderTop: '1px solid', borderColor: 'divider' }}>
            <ListRow last gap={1.5} align="start">
              <CatGlyph icon={use.icon} size={32} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="bodyStrong">
                  {use.line}{use.where && `, ${use.where.startsWith('Every') ? 'except United and Chase Travel' : use.where}`}
                </Typography>
                <Typography variant="body" sx={{ mt: 0.25 }}>
                  Use {best.card.name} for {rateText(best)}
                </Typography>
                <Typography variant="label" sx={{ mt: 0.25, color: 'text.secondary' }}>
                  You use {current.card.name} for {rateText(current)}
                </Typography>
              </Box>
              <Typography variant="bodyStrong" sx={tabularNums}>${Math.round(yearly)} a year</Typography>
            </ListRow>
          </Box>
        ))}
        <Box
          component="button"
          type="button"
          aria-expanded={showRest}
          onClick={() => setShowRest(!showRest)}
          sx={{
            display: 'flex', alignItems: 'center', gap: 1, width: '100%', minHeight: 48, px: 2.5, border: 0, borderTop: '1px solid', borderColor: 'divider',
            bgcolor: 'background.sunken', fontFamily: 'inherit', typography: 'body', color: 'text.secondary', cursor: 'pointer', textAlign: 'start',
            [HOVER]: { '&:hover': { bgcolor: 'hover.control' } }, '&:active': { bgcolor: 'hover.control' }, ...focusRing,
          }}
        >
          <Chevron open={showRest} />
          {changes.length === 0 ? `See all ${fine.length}` : `${fine.length} others are fine as they are`}
        </Box>
        <Collapse in={showRest}>
          <Box sx={{ px: 2.5, py: 1, borderTop: '1px solid', borderColor: 'divider' }}>
            {fine.map(({ use, current }) => (
              <Row key={use.kind} justify="between" gap={2} sx={{ minHeight: 40, typography: 'body' }}>
                <span>{use.line}{use.where && <Box component="span" sx={{ color: 'text.secondary' }}>, {use.where}</Box>}</span>
                <Row gap={2} sx={{ textAlign: 'end' }}>
                  {current.card.name}
                  <Box sx={{ width: 40, color: 'text.secondary', ...tabularNums }}>{worthText(current.worth)}</Box>
                </Row>
              </Row>
            ))}
          </Box>
        </Collapse>
      </Box>
    </SurfaceCard>
  )
}
