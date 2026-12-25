import { useState } from 'react'
import Box from '@mui/material/Box'
import Collapse from '@mui/material/Collapse'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import { CatGlyph, Chevron, ExitList, Row, Stack, SurfaceCard } from '@/components/ui'
import { sumMoney } from '@/lib/budget'
import { fmtDollars } from '@/lib/format'
import { HOVER, tabularNums } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import { focusRing } from '../../(app)/navItems'
import { PayerAvatar } from '../../(app)/transactions/PayerAvatar'
import type { VariantProps } from './ByDate'
import { byFee, cardOf, feeOf, groupByPurchase, isLeft, leftIn, mergeSame, nameOf, nextMonthStart, noteOf, shortDollars, valueOf, whenOf, type Item, type Purchase } from './model'
import { FeeLine, HowTo, NoFeeCards, Nothing, quiet, topLine, UsesList } from './parts'
import { UseButton, type Acts } from './UseButton'

function Option({ item, acts, first }: { item: Item; acts: Acts; first: boolean }) {
  return (
    <Stack gap={1} sx={{ px: 2.5, py: 2, ...(!first && topLine) }}>
      <Row align="start" gap={1}>
        <PayerAvatar ownerId={item.card.ownerId} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ typography: 'bodyStrong', overflowWrap: 'anywhere' }}>{nameOf(item)}</Box>
          <Box sx={{ typography: 'label', ...quiet }}>
            {[cardOf(item), whenOf(item).toLowerCase().replace(/until (\w)/, (_, c: string) => `until ${c.toUpperCase()}`), noteOf(item)].filter(Boolean).join(', ')}
          </Box>
        </Box>
        <Row gap={1} sx={{ flex: 'none', mt: -0.5, mr: -1 }}>
          <Box sx={{ typography: 'bodyStrong', ...tabularNums }}>{valueOf(item)}</Box>
          <UseButton item={item} acts={acts} />
        </Row>
      </Row>
      <Box sx={{ pl: { xs: 0, sm: 3.5 } }}>
        <HowTo item={item} />
      </Box>
    </Stack>
  )
}

function Options({ purchase, acts }: { purchase: Purchase; acts: Acts }) {
  const left = purchase.items.filter(isLeft)
  const used = purchase.items.filter((i) => i.uses.length > 0)
  return (
    <>
      {left.length === 0 && (
        <Typography variant="body" sx={{ px: 2.5, py: 2, ...quiet }}>
          Nothing left to use here for now.
        </Typography>
      )}
      <ExitList key={purchase.key}>
        {left.map((item, i) => (
          <Option key={item.id} item={item} acts={acts} first={i === 0} />
        ))}
      </ExitList>
      {used.length > 0 && (
        <Box sx={{ px: 2.5, py: 1.5, ...topLine }}>
          <Box sx={{ typography: 'label', ...quiet }}>Used so far</Box>
          {used.map((item) => (
            <Box key={item.id} sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) 280px' }, columnGap: 2 }}>
              <Row gap={1} sx={{ typography: 'body', minHeight: 32, alignSelf: 'start' }}>
                <PayerAvatar ownerId={item.card.ownerId} size={16} />
                {nameOf(item)}
              </Row>
              <Box><UsesList item={item} uses={item.uses} acts={acts} /></Box>
            </Box>
          ))}
        </Box>
      )}
    </>
  )
}

function PurchaseButton({ purchase, selected, onSelect, folds }: { purchase: Purchase; selected: boolean; onSelect: () => void; folds: boolean }) {
  const left = purchase.items.filter(isLeft)
  const dollars = leftIn(left)
  return (
    <Box
      component="button"
      type="button"
      aria-pressed={folds ? undefined : selected}
      aria-expanded={folds ? selected : undefined}
      onClick={onSelect}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        width: '100%',
        minHeight: folds ? 52 : 40,
        px: folds ? 2.5 : 1.25,
        border: 0,
        borderRadius: folds ? 0 : radius.inner,
        bgcolor: selected && !folds ? 'hover.control' : 'transparent',
        fontFamily: 'inherit',
        typography: 'body',
        color: 'text.primary',
        textAlign: 'start',
        cursor: 'pointer',
        touchAction: 'manipulation',
        [HOVER]: { '&:hover': { bgcolor: selected && !folds ? 'hover.control' : 'hover.row' } },
        ...focusRing,
      }}
    >
      <CatGlyph icon={purchase.icon} size={26} />
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>{purchase.title}</Box>
      <Box component="span" sx={{ ...quiet, ...tabularNums }}>
        {dollars > 0 ? shortDollars(dollars) : left.length > 0 ? 'Free' : 'Used'}
      </Box>
      {folds && <Box sx={{ display: 'flex', ...quiet }}><Chevron open={selected} /></Box>}
    </Box>
  )
}

export function ByPurchase({ cards, items, view, acts }: VariantProps) {
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const purchases = groupByPurchase(mergeSame(items))
  const [picked, setPicked] = useState<string | null>(purchases[0]?.key ?? null)
  const selected = purchases.find((p) => p.key === picked) ?? (isPhone ? undefined : purchases[0])
  const fees = cards.map(feeOf).toSorted(byFee)
  const paid = fees.filter((f) => f.fee > 0)

  return (
    <Stack gap={3}>
      <SurfaceCard>
        <Typography variant="panelTitle" component="h2" sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          What are you about to buy?
        </Typography>
        {items.every((i) => !isLeft(i)) && <Box sx={{ borderBottom: '1px solid', borderColor: 'divider' }}><Nothing view={view} next={nextMonthStart()} /></Box>}
        {isPhone ? (
          purchases.map((p, i) => (
            <Box key={p.key} sx={i > 0 ? topLine : undefined}>
              <PurchaseButton purchase={p} selected={p === selected} onSelect={() => setPicked(p === selected ? null : p.key)} folds />
              <Collapse in={p === selected} unmountOnExit>
                <Box sx={topLine}><Options purchase={p} acts={acts} /></Box>
              </Collapse>
            </Box>
          ))
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: '296px minmax(0, 1fr)', minHeight: 360 }}>
            <Stack gap={0.25} sx={{ p: 1.25, borderRight: '1px solid', borderColor: 'divider' }}>
              {purchases.map((p) => (
                <PurchaseButton key={p.key} purchase={p} selected={p === selected} onSelect={() => setPicked(p.key)} folds={false} />
              ))}
            </Stack>
            <Box sx={{ minWidth: 0 }}>{selected && <Options purchase={selected} acts={acts} />}</Box>
          </Box>
        )}
      </SurfaceCard>
      <SurfaceCard>
        <Stack gap={2} sx={{ px: 2.5, py: 2.5 }}>
          <Box>
            <Typography variant="panelTitle" component="h2">Are the fees worth it?</Typography>
            <Typography variant="body" sx={{ mt: 0.5, ...quiet }}>
              {fmtDollars(sumMoney(fees, (f) => f.back))} back against {fmtDollars(sumMoney(paid, (f) => f.fee))} in fees, counted since each card’s last one.
            </Typography>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' }, columnGap: 5, rowGap: 2 }}>
            {paid.map((f) => (
              <FeeLine key={f.card.id} fee={f} />
            ))}
          </Box>
          <NoFeeCards fees={fees.filter((f) => f.fee === 0)} />
        </Stack>
      </SurfaceCard>
    </Stack>
  )
}
