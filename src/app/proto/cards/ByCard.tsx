import { useState } from 'react'
import Box from '@mui/material/Box'
import Collapse from '@mui/material/Collapse'
import Typography from '@mui/material/Typography'
import { Chevron, ExitList, Row, Stack, SurfaceCard } from '@/components/ui'
import { sumMoney } from '@/lib/budget'
import { fmtDollars, fmtNearDay } from '@/lib/format'
import { HOVER, tabularNums, truncate } from '@/lib/sx'
import { focusRing } from '../../(app)/navItems'
import { PayerAvatar } from '../../(app)/transactions/PayerAvatar'
import type { VariantProps } from './ByDate'
import { byFee, bySoonest, feeOf, isLeft, isSoon, leftIn, nameOf, noteOf, shortDollars, valueOf, whenOf, type Fee, type Item } from './model'
import { HowTo, Meter, quiet, topLine, UsesList } from './parts'
import { AskButton, UseButton, type Acts } from './UseButton'

const plainButton = {
  border: 0,
  bgcolor: 'transparent',
  fontFamily: 'inherit',
  color: 'text.primary',
  textAlign: 'start',
  touchAction: 'manipulation',
  ...focusRing,
}

function Perk({ item, acts }: { item: Item; acts: Acts }) {
  const [open, setOpen] = useState(false)
  const words = [whenOf(item), noteOf(item)].filter(Boolean).join(', ')
  return (
    <Box>
      <Row gap={1} sx={{ pl: { xs: 2.5, sm: 6 }, pr: 1.5, minHeight: 48 }}>
        <Box component="button" type="button" aria-expanded={open} onClick={() => setOpen(!open)} sx={{ ...plainButton, flex: 1, minWidth: 0, p: 0, py: 0.75, cursor: 'pointer' }}>
          <Box sx={{ typography: 'body', overflowWrap: 'anywhere', [HOVER]: { 'button:hover > &': { color: 'primary.main' } } }}>{nameOf(item)}</Box>
          <Box sx={{ typography: 'label', color: isSoon(item) ? 'text.primary' : 'text.secondary' }}>{words}</Box>
        </Box>
        <Box sx={{ typography: 'body', flex: 'none', ...tabularNums }}>{valueOf(item)}</Box>
        <Row justify="end" sx={{ width: 72, flex: 'none' }}>
          <UseButton item={item} acts={acts} />
        </Row>
      </Row>
      <Collapse in={open} unmountOnExit>
        <Box sx={{ pl: { xs: 2.5, sm: 6 }, pr: 2.5, pb: 2 }}>
          <HowTo item={item} />
        </Box>
      </Collapse>
    </Box>
  )
}

function CardBlock({ fee, items, open, onToggle, acts, first }: { fee: Fee; items: Item[]; open: boolean; onToggle: () => void; acts: Acts; first: boolean }) {
  const { card } = fee
  const left = items.filter(isLeft).toSorted(bySoonest)
  const used = items.filter((i) => i.uses.length > 0)
  const dollars = leftIn(left)
  const soon = left.filter((i) => isSoon(i) && i.status.left)
  const summary = left.length === 0
    ? 'Nothing left to use'
    : soon.length > 0
      ? `${shortDollars(leftIn(soon))} ends in the next 2 weeks`
      : dollars > 0
        ? `${shortDollars(dollars)} left to use`
        : `${left.length} to use`
  const back = (
    <>
      {(fee.fee > 0 || fee.back > 0) && fmtDollars(fee.back)}
      <Box component="span" sx={{ ...quiet, fontWeight: 500 }}>{fee.fee > 0 ? ` of ${fmtDollars(fee.fee)}` : fee.back > 0 ? ' back, no fee' : 'No fee'}</Box>
    </>
  )
  const empty = items.length === 0

  return (
    <Box component="section" aria-label={card.product.name} sx={first ? undefined : topLine}>
      <Box
        component="button"
        type="button"
        disabled={empty}
        aria-expanded={empty ? undefined : open}
        onClick={onToggle}
        sx={{
          ...plainButton,
          display: 'grid',
          gridTemplateColumns: { xs: '16px minmax(0, 1fr) auto', sm: '16px minmax(0, 1fr) 160px 116px' },
          alignItems: 'center',
          columnGap: 1.5,
          width: '100%',
          minHeight: 64,
          px: 2.5,
          py: 1.25,
          cursor: empty ? 'default' : 'pointer',
          ...(!empty && { [HOVER]: { '&:hover': { bgcolor: 'hover.row' } }, '&:active': { bgcolor: 'hover.control' } }),
        }}
      >
        <Box sx={{ display: 'flex', color: 'text.secondary' }}>{!empty && <Chevron open={open} />}</Box>
        <Box sx={{ minWidth: 0 }}>
          <Row gap={0.75}>
            <Box title={card.product.name} sx={{ typography: 'bodyStrong', ...truncate }}>{card.product.name}</Box>
            <PayerAvatar ownerId={card.ownerId} size={16} />
          </Row>
          <Box sx={{ typography: 'label', ...quiet, ...truncate }}>{empty ? (card.product.perks.length > 0 ? 'Your other cards already cover its perks' : 'No perks to track') : summary}</Box>
        </Box>
        <Box sx={{ display: { xs: 'none', sm: 'block' } }}>{fee.fee > 0 && <Meter part={fee.back / fee.fee} />}</Box>
        <Box sx={{ typography: 'bodyStrong', textAlign: 'end', ...tabularNums }}>{back}</Box>
      </Box>
      <Collapse in={open && !empty} unmountOnExit>
        <Box sx={{ pb: 1.5 }}>
          <ExitList>
            {left.map((item) => (
              <Perk key={item.id} item={item} acts={acts} />
            ))}
          </ExitList>
          {used.length > 0 && (
            <Box sx={{ pl: { xs: 2.5, sm: 6 }, pr: 2.5, pt: 1.5 }}>
              <Box sx={{ typography: 'label', ...quiet, pb: 0.5 }}>Used so far</Box>
              {used.map((item) => (
                <Box key={item.id} sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) 280px' }, columnGap: 2, py: 0.25 }}>
                  <Box sx={{ typography: 'body', py: 0.75 }}>{nameOf(item)}</Box>
                  <Box><UsesList item={item} uses={item.uses} acts={acts} /></Box>
                </Box>
              ))}
            </Box>
          )}
          <Row justify="between" gap={2} sx={{ pl: { xs: 2.5, sm: 6 }, pr: 1.5, minHeight: 40, typography: 'label', ...quiet }}>
            {fee.renews
              ? `${fee.fee > 0 ? 'Next fee' : 'Perks reset'} ${fmtNearDay(fee.renews)}`
              : 'Opening date unknown, so some end dates are missing'}
            {!card.openedOn && (
              <AskButton label="Add date" ariaLabel={`Add the date ${card.product.name} was opened`} field="Date opened" type="date" initial="" onSave={(day) => acts.setOpened(card.id, day)} />
            )}
          </Row>
        </Box>
      </Collapse>
    </Box>
  )
}

export function ByCard({ cards, items, acts }: VariantProps) {
  const fees = cards.map(feeOf).toSorted((a, b) => byFee(a, b) || Number(b.card.product.perks.length > 0) - Number(a.card.product.perks.length > 0))
  const [openIds, setOpenIds] = useState<string[]>(fees.slice(0, 1).map((f) => f.card.id))
  const toggle = (id: string) => setOpenIds(openIds.includes(id) ? openIds.filter((o) => o !== id) : [...openIds, id])
  const total = sumMoney(fees, (f) => f.fee)

  return (
    <SurfaceCard>
      <Stack gap={0.75} sx={{ px: 2.5, py: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Row align="baseline" gap={0.75}>
          <Typography variant="statXl">{fmtDollars(sumMoney(fees, (f) => f.back))}</Typography>
          <Typography variant="body" sx={quiet}>{total > 0 ? `back, of ${fmtDollars(total)} in fees` : 'back'}</Typography>
        </Row>
        <Typography variant="body" sx={{ ...quiet, textWrap: 'pretty' }}>
          Counted since each card’s last yearly fee.
        </Typography>
      </Stack>
      {fees.map((fee, i) => (
        <CardBlock
          key={fee.card.id}
          fee={fee}
          items={items.filter((item) => item.card.id === fee.card.id)}
          open={openIds.includes(fee.card.id)}
          onToggle={() => toggle(fee.card.id)}
          acts={acts}
          first={i === 0}
        />
      ))}
    </SurfaceCard>
  )
}
