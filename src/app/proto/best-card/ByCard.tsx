import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { Dot, Row } from '@/components/ui'
import { tabularNums } from '@/lib/sx'
import { radius, shadow } from '@/lib/tokens'
import { CARDS, rank, rateText, USES, worthText } from './data'
import { Basis, type VariantProps } from './parts'

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

export function ByCard({ person, values, in2027 }: VariantProps) {
  const wins = USES[person]!.map((use) => ({ use, best: rank(person, use.kind, values, in2027)[0]! }))
  const cards = CARDS[person]!
    .map((card) => ({ card, wins: wins.filter((w) => w.best.card.id === card.id) }))
    .toSorted((a, b) => b.wins.length - a.wins.length)
  const used = cards.filter((c) => c.wins.length > 0)
  const unused = cards.filter((c) => c.wins.length === 0)
  return (
    <Box
      sx={{
        display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 336px' }, bgcolor: 'background.paper',
        border: '1px solid', borderColor: 'divider', borderRadius: radius.card, boxShadow: shadow.raised, overflow: 'clip',
      }}
    >
      <Box component="section" aria-label="What each card is for" sx={{ minWidth: 0 }}>
        {used.map(({ card, wins }, i) => (
          <Box
            key={card.id}
            sx={{
              display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '200px minmax(0, 1fr)' }, columnGap: 2, px: 2.5, py: 1.5,
              borderTop: i > 0 ? '1px solid' : 0, borderColor: 'divider',
            }}
          >
            <Typography variant="panelTitle" component="h2" sx={{ m: 0, py: 1 }}>{card.name}</Typography>
            <Box sx={{ minWidth: 0 }}>
              {wins.map(({ use, best }) => (
                <Row key={use.kind} justify="between" gap={2} sx={{ minHeight: 36, typography: 'body' }}>
                  <Box sx={{ minWidth: 0 }}>
                    {use.line}
                    {use.where && <Box component="span" sx={{ color: 'text.secondary' }}>, {/^(Booked|Other|Ordered|Online|Every|Streaming)/.test(use.where) ? lower(use.where) : use.where}</Box>}
                    {best.dropsTo && (
                      <Row gap={0.75} sx={{ typography: 'label', color: 'text.secondary' }}>
                        <Dot size={6} color="chart.warning" />{best.dropsTo}x from January 1
                      </Row>
                    )}
                  </Box>
                  <Row gap={2} sx={{ flex: 'none', color: 'text.secondary' }}>
                    {rateText(best)}
                    <Box sx={{ width: 40, textAlign: 'end', color: 'text.primary', ...tabularNums }}>{worthText(best.worth)}</Box>
                  </Row>
                </Row>
              ))}
            </Box>
          </Box>
        ))}
        {unused.length > 0 && (
          <Typography variant="body" sx={{ px: 2.5, py: 2, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'background.sunken', color: 'text.secondary', textWrap: 'pretty' }}>
            Never the best for earning: {unused.map((c) => c.card.name).join(', ')}. {unused.length > 1 ? 'They' : 'It'} may still have perks.
          </Typography>
        )}
      </Box>
      <Box component="aside" aria-label="How this is worked out" sx={{ borderLeft: { md: '1px solid' }, borderColor: { md: 'divider' }, '& > section:first-of-type': { borderTop: { md: 0 } } }}>
        <Basis values={values} />
      </Box>
    </Box>
  )
}
