import { useState } from 'react'
import Box from '@mui/material/Box'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import { ExitList, Row, Stack } from '@/components/ui'
import { sumMoney } from '@/lib/budget'
import { fmtDollars } from '@/lib/format'
import { HOVER, tabularNums, truncate } from '@/lib/sx'
import { radius, shadow } from '@/lib/tokens'
import { PanelHead } from '../../(app)/accounts/PanelHead'
import { DetailsSheet } from '../../(app)/DetailsSheet'
import { focusRing } from '../../(app)/navItems'
import { PanelSection } from '../../(app)/PanelSection'
import { PayerAvatar } from '../../(app)/transactions/PayerAvatar'
import { byFee, cardOf, feeOf, groupByDate, isLeft, leftIn, mergeSame, nameOf, nextMonthStart, noteOf, partOf, shortDollars, valueOf, whenOf, type Item, type SampleCard } from './model'
import { FeeLine, HowTo, NoFeeCards, Nothing, quiet, topLine, UsesList } from './parts'
import { AskButton, UseButton, type Acts } from './UseButton'

export interface VariantProps {
  cards: SampleCard[]
  items: Item[]
  view: string
  acts: Acts
}

function PerkRow({ item, selected, onSelect, acts }: { item: Item; selected: boolean; onSelect: () => void; acts: Acts }) {
  const note = noteOf(item)
  return (
    <Row
      gap={0.5}
      sx={{
        mx: 1,
        pr: 0.5,
        borderRadius: radius.inner,
        bgcolor: selected ? 'hover.control' : 'transparent',
        [HOVER]: { '&:hover': { bgcolor: selected ? 'hover.control' : 'hover.row' } },
      }}
    >
      <Box
        component="button"
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        sx={{
          flex: 1,
          minWidth: 0,
          display: 'grid',
          gridTemplateColumns: { xs: '26px minmax(0, 1fr) 56px', sm: '26px minmax(0, 1.2fr) minmax(0, 1fr) 56px' },
          alignItems: 'center',
          columnGap: 1,
          minHeight: { xs: 52, sm: 40 },
          px: 1.5,
          border: 0,
          borderRadius: radius.inner,
          bgcolor: 'transparent',
          fontFamily: 'inherit',
          typography: 'body',
          color: 'text.primary',
          textAlign: 'start',
          cursor: 'pointer',
          touchAction: 'manipulation',
          ...focusRing,
        }}
      >
        <PayerAvatar ownerId={item.card.ownerId} />
        <Box sx={{ minWidth: 0 }}>
          <Box title={nameOf(item)} sx={truncate}>{nameOf(item)}</Box>
          <Box sx={{ display: { sm: 'none' }, typography: 'label', ...quiet, ...truncate }}>
            {cardOf(item)}
            {note && `, ${note}`}
          </Box>
        </Box>
        <Box sx={{ display: { xs: 'none', sm: 'block' }, ...quiet, ...truncate }}>
          {cardOf(item)}
          {note && `, ${note}`}
        </Box>
        <Box sx={{ textAlign: 'end', ...tabularNums }}>{valueOf(item)}</Box>
      </Box>
      <Row justify="end" sx={{ width: 76, flex: 'none' }}>
        <UseButton item={item} acts={acts} />
      </Row>
    </Row>
  )
}

function Fees({ cards }: { cards: SampleCard[] }) {
  const fees = cards.map(feeOf).toSorted(byFee)
  const paid = fees.filter((f) => f.fee > 0)
  return (
    <>
      <PanelHead label="Back from your cards" value={fmtDollars(sumMoney(fees, (f) => f.back))}>
        {paid.length > 0 ? `Against ${fmtDollars(sumMoney(paid, (f) => f.fee))} a year in fees` : 'No yearly fees'}
      </PanelHead>
      {paid.length > 0 && (
        <PanelSection title="Since each card’s last fee">
          <Stack gap={2} sx={{ mt: 0.5 }}>
            {paid.map((f) => (
              <FeeLine key={f.card.id} fee={f} />
            ))}
            <NoFeeCards fees={fees.filter((f) => f.fee === 0)} />
          </Stack>
        </PanelSection>
      )}
    </>
  )
}

function Details({ item, acts, onClose }: { item: Item; acts: Acts; onClose: () => void }) {
  return (
    <>
      <PanelHead label={nameOf(item)} value={valueOf(item)} onClose={onClose}>
        {[whenOf(item), partOf(item)?.toLowerCase()].filter(Boolean).join(', ')}
      </PanelHead>
      <PanelSection title="How to use it">
        <HowTo item={item} />
      </PanelSection>
      <PanelSection title={item.sameOn.length > 1 ? 'Cards' : 'Card'}>
        {item.sameOn.map((c) => (
          <Row key={c.id} gap={1} sx={{ minHeight: 28, typography: 'body' }}>
            <PayerAvatar ownerId={c.ownerId} />
            {c.product.name}
          </Row>
        ))}
      </PanelSection>
      {item.uses.length > 0 && (
        <PanelSection title="Used so far">
          <UsesList item={item} uses={item.uses} acts={acts} />
        </PanelSection>
      )}
    </>
  )
}

export function ByDate({ cards, items, view, acts }: VariantProps) {
  const [openId, setOpenId] = useState<string | null>(null)
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const all = mergeSame(items)
  const groups = groupByDate(all.filter(isLeft))
  const open = all.find((i) => i.id === openId)
  const close = () => setOpenId(null)
  const details = open ? <Details key={open.id} item={open} acts={acts} onClose={close} /> : null
  const missing = cards.filter((c) => items.some((i) => i.card.id === c.id && i.status.state === 'datesUnknown'))

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 336px' },
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: radius.card,
        boxShadow: shadow.raised,
        overflow: 'clip',
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        {groups.length === 0 && <Nothing view={view} next={nextMonthStart()} />}
        <ExitList key={view}>
          {groups.map(({ key, title, items: rows }, i) => (
            <Box key={key} component="section" aria-label={title} sx={{ py: 1, ...(i > 0 && topLine) }}>
              <Row sx={{ minHeight: 40, px: 2.5, typography: 'bodyStrong' }}>
                <Box component="span" sx={{ flex: 1 }}>{title}</Box>
                {leftIn(rows) > 0 && <Box component="span" sx={tabularNums}>{shortDollars(leftIn(rows))}</Box>}
                <Box sx={{ width: 84, flex: 'none' }} />
              </Row>
              {key === 'unknown' &&
                missing.map((c) => (
                  <Row key={c.id} justify="between" gap={1} sx={{ minHeight: 40, pl: 2.5, pr: 1.5, typography: 'body', ...quiet }}>
                    These reset each year on the day {c.product.name} was opened.
                    <AskButton label="Add date" ariaLabel={`Add the date ${c.product.name} was opened`} field="Date opened" type="date" initial="" onSave={(day) => acts.setOpened(c.id, day)} />
                  </Row>
                ))}
              <ExitList>
                {rows.map((item) => (
                  <PerkRow key={item.id} item={item} selected={item.id === openId} onSelect={() => setOpenId(item.id === openId ? null : item.id)} acts={acts} />
                ))}
              </ExitList>
            </Box>
          ))}
        </ExitList>
      </Box>
      {isPhone ? (
        <Box sx={{ minWidth: 0, ...topLine }}>
          <Fees cards={cards} />
        </Box>
      ) : (
        <Box component="aside" aria-label={open ? 'Perk details' : 'Fees'} sx={{ minWidth: 0, borderLeft: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ position: 'sticky', top: 60, maxHeight: 'calc(100dvh - 60px)', overflowY: 'auto' }}>{details ?? <Fees cards={cards} />}</Box>
        </Box>
      )}
      <DetailsSheet label="Perk details" onClose={close}>
        {isPhone ? details : null}
      </DetailsSheet>
    </Box>
  )
}
