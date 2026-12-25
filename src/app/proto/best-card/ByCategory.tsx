import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { DetailsSheet } from '@/app/(app)/DetailsSheet'
import { focusRing } from '@/app/(app)/navItems'
import { CatGlyph, Dot, Row } from '@/components/ui'
import { HOVER, tabularNums } from '@/lib/sx'
import { radius, shadow } from '@/lib/tokens'
import { rank, rateText, USES, worthText } from './data'
import { Basis, Ranking, type VariantProps } from './parts'

const COLUMNS = { xs: 'minmax(0, 1fr) auto', md: 'minmax(0, 1fr) minmax(0, 1fr) 56px' }

export function ByCategory({ isPhone, ...props }: VariantProps) {
  const { person, values, in2027 } = props
  const [openKind, setOpenKind] = useState<string | null>(null)
  const uses = USES[person]!
  const open = uses.find((u) => u.kind === openKind)
  const close = () => {
    document.getElementById(`use-${openKind}`)?.focus()
    setOpenKind(null)
  }
  const ranking = open ? <Ranking key={open.kind} {...props} use={open} onClose={close} /> : null

  return (
    <Box
      onKeyDown={(e) => e.key === 'Escape' && open && close()}
      sx={{
        display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 336px' }, bgcolor: 'background.paper',
        border: '1px solid', borderColor: 'divider', borderRadius: radius.card, boxShadow: shadow.raised, overflow: 'clip',
      }}
    >
      <Box component="section" aria-label="Best card to use" sx={{ minWidth: 0, pb: 1 }}>
        <Row justify="between" sx={{ px: 2.5, pt: 2, pb: 1 }}>
          <Typography variant="panelTitle" component="h2" sx={{ m: 0 }}>Best card to use</Typography>
          <Typography variant="label" sx={{ color: 'text.secondary' }}>Worth about</Typography>
        </Row>
        {uses.map((use, i) => {
          const best = rank(person, use.kind, values, in2027)[0]!
          const first = uses[i - 1]?.line !== use.line
          const selected = open === use
          return (
            <Box
              key={use.kind}
              id={`use-${use.kind}`}
              component="button"
              type="button"
              aria-pressed={selected}
              onClick={() => setOpenKind(selected ? null : use.kind)}
              sx={{
                display: 'grid', gridTemplateColumns: COLUMNS, columnGap: 2, alignItems: 'center', width: 'calc(100% - 16px)', mx: 1, px: 1.5,
                mt: first && i > 0 ? 0.5 : 0, minHeight: { xs: 56, md: 44 }, border: 0, borderRadius: radius.inner, fontFamily: 'inherit',
                typography: 'body', color: 'text.primary', textAlign: 'start', cursor: 'pointer', touchAction: 'manipulation',
                bgcolor: selected ? 'hover.control' : 'transparent',
                [HOVER]: { '&:hover': { bgcolor: selected ? 'hover.control' : 'hover.row' } },
                '&:active': { bgcolor: 'hover.control' },
                ...focusRing,
              }}
            >
              <Row component="span" gap={1.5} sx={{ minWidth: 0 }}>
                <Box component="span" sx={{ width: 26, flex: 'none' }}>{first && <CatGlyph icon={use.icon} size={26} />}</Box>
                <Box component="span" sx={{ minWidth: 0 }}>
                  {first ? (
                    <>
                      <Box component="span" sx={{ typography: 'bodyStrong' }}>{use.line}</Box>
                      {use.where && <Box component="span" sx={{ display: 'block', typography: 'label', color: 'text.secondary' }}>{use.where}</Box>}
                    </>
                  ) : (
                    <Box component="span" sx={{ typography: 'label', color: 'text.secondary' }}>{use.where}</Box>
                  )}
                </Box>
              </Row>
              <Box component="span" sx={{ minWidth: 0, textAlign: { xs: 'end', md: 'start' } }}>
                {best.card.name}
                <Row component="span" gap={0.75} sx={{ typography: 'label', color: 'text.secondary', justifyContent: { xs: 'flex-end', md: 'flex-start' } }}>
                  {best.dropsTo && <Dot size={6} color="chart.warning" />}
                  {rateText(best)}
                  {best.dropsTo ? `, ${best.dropsTo}x from Jan 1` : ''}
                  {isPhone && <Box component="span" sx={{ color: 'text.primary', ...tabularNums }}>{worthText(best.worth)}</Box>}
                </Row>
              </Box>
              {!isPhone && <Box component="span" sx={{ textAlign: 'end', ...tabularNums }}>{worthText(best.worth)}</Box>}
            </Box>
          )
        })}
      </Box>
      {isPhone ? (
        <Basis values={values} />
      ) : (
        <Box component="aside" aria-label={open ? 'All cards for this category' : 'How this is worked out'} sx={{ borderLeft: '1px solid', borderColor: 'divider', '& > section:first-of-type': { borderTop: 0 } }}>
          {ranking ?? <Basis values={values} />}
        </Box>
      )}
      <DetailsSheet label="All cards for this category" onClose={close}>{isPhone ? ranking : null}</DetailsSheet>
    </Box>
  )
}
