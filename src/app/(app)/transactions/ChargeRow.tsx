'use client'

import { memo } from 'react'
import Box from '@mui/material/Box'
import { Dot, Row } from '@/components/ui'
import { fmtMoney } from '@/lib/format'
import { firstName } from '@/lib/members'
import { roundCents } from '@/lib/budget'
import { COARSE, HOVER, tabularNums, TOUCH_SIZE, truncate } from '@/lib/sx'
import type { Charge } from '@/server/transactions'
import { useHousehold } from '../HouseholdContext'
import { focusRing } from '../navItems'
import { leafName } from '../briefing/digest'
import { PayerAvatar } from './PayerAvatar'

const wideOnly = { display: { xs: 'none', md: 'block' } }
const phoneOnly = { display: { md: 'none' } }

export const rowId = (id: string) => `charge-${id}`

export const ChargeRow = memo(function ChargeRow({
  charge,
  selected,
  narrow,
  onSelect,
}: {
  charge: Charge
  selected: boolean
  narrow: boolean
  onSelect: (id: string) => void
}) {
  const { me, partner } = useHousehold()
  const { amount, partnerAmount, ownerId, refund, refundSince } = charge
  const back = refundSince ? 'due back' : 'refunded'

  function myShare(): string | null {
    if (!partner || !partnerAmount) return null
    const mine = ownerId === partner.id ? partnerAmount : roundCents(amount - partnerAmount)
    if (mine === 0) return `All ${firstName(partner)}’s`
    return mine === amount ? 'All yours' : `${fmtMoney(mine)} yours`
  }

  const share = myShare()
  const category =
    amount === 0 ? (
      refundSince ? 'Refund expected' : 'Refunded'
    ) : charge.filed && charge.category ? (
      `${leafName(charge.category)}${refund > 0 ? `, ${fmtMoney(refund)} ${back}` : ''}`
    ) : (
      <Row inline gap={0.75}>
        <Dot size={6} color="chart.warning" />
        Not approved
      </Row>
    )

  return (
    <Box
      id={rowId(charge.id)}
      component="button"
      type="button"
      data-charge={charge.id}
      aria-pressed={selected}
      onClick={() => onSelect(charge.id)}
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr) auto',
          md: narrow ? 'minmax(0, 1fr) 180px 24px 88px' : 'minmax(0, 1fr) 210px 24px 108px 100px',
        },
        alignItems: 'center',
        columnGap: 2,
        width: '100%',
        minHeight: 36,
        [COARSE]: { minHeight: TOUCH_SIZE },
        px: 2.5,
        py: { xs: 1, md: 0 },
        border: 0,
        textAlign: 'start',
        fontFamily: 'inherit',
        typography: 'body',
        color: 'text.primary',
        cursor: 'pointer',
        touchAction: 'manipulation',
        bgcolor: selected ? 'hover.control' : 'transparent',
        [HOVER]: { '&:hover': { bgcolor: selected ? 'hover.control' : 'hover.row' } },
        '&:active': { bgcolor: 'hover.control' },
        ...focusRing,
      }}
    >
      <Box title={charge.merchant} sx={truncate}>
        <Box component="span" sx={{ typography: 'bodyStrong' }}>
          {charge.merchant}
        </Box>
        {charge.note && !narrow && (
          <Box component="span" sx={{ display: { xs: 'none', md: 'inline' }, ml: 1.25, color: 'text.secondary' }}>
            {charge.note}
          </Box>
        )}
      </Box>
      <Box sx={{ ...truncate, ...wideOnly, color: 'text.secondary' }}>{category}</Box>
      <Box sx={{ display: { xs: 'none', md: 'flex' }, justifyContent: 'center' }}>
        <PayerAvatar ownerId={ownerId ?? (partner ? null : me.id)} />
      </Box>
      {!narrow && (
        <Box sx={{ ...wideOnly, textAlign: 'end', whiteSpace: 'nowrap', color: 'text.secondary', ...tabularNums }}>{share}</Box>
      )}
      <Box
        component={amount === 0 ? 's' : 'span'}
        sx={{ typography: 'bodyStrong', textAlign: 'end', color: amount === 0 ? 'text.secondary' : undefined, ...tabularNums }}
      >
        {fmtMoney(amount || refund)}
      </Box>
      <Row gap={0.75} sx={{ ...phoneOnly, minWidth: 0, typography: 'label', color: 'text.secondary' }}>
        <PayerAvatar ownerId={ownerId ?? (partner ? null : me.id)} size={16} />
        <Box component="span" sx={truncate}>
          {category}
        </Box>
      </Row>
      <Box sx={{ ...phoneOnly, textAlign: 'end', typography: 'label', color: 'text.secondary', ...tabularNums }}>{share}</Box>
    </Box>
  )
})
