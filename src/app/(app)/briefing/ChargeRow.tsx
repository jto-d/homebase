'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import { EditableMoney, ListRow, Row, Stack } from '@/components/ui'
import { fmtDay, fmtMoney } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import type { Desk } from './BriefingView'
import type { Charge } from './digest'

export function ChargeRow({
  charge,
  desk,
  showReason,
  last,
  children,
  below,
}: {
  charge: Charge
  desk: Desk
  showReason: boolean
  last: boolean
  children?: React.ReactNode
  below?: React.ReactNode
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const { account, originalAmount, refund, refundExpected } = charge
  const where = [
    fmtDay(charge.date),
    charge.ownerId ? null : 'Joint',
    account && (account.lastFour ? `${account.name} •${account.lastFour}` : account.name),
    refund > 0 ? `${fmtMoney(refund)} ${refundExpected ? 'refund expected' : 'refunded'}` : null,
  ]
  const choose = (run: () => void) => () => {
    setAnchor(null)
    run()
  }

  return (
    <ListRow last={last} gap={1.5} wrap>
      <Stack gap={0.25} sx={{ flex: '1 1 160px', minWidth: 0 }}>
        <Typography variant="bodyStrong">{charge.merchant}</Typography>
        <Typography variant="label" sx={{ color: 'text.secondary' }}>
          {where.filter(Boolean).join(' · ')}
        </Typography>
        {charge.note && <Typography variant="label">&ldquo;{charge.note}&rdquo;</Typography>}
        {showReason && charge.reason && (
          <Typography variant="label" sx={{ color: 'text.secondary' }}>
            {charge.reason}
          </Typography>
        )}
      </Stack>
      {children && <Box sx={{ typography: 'body' }}>{children}</Box>}
      <Row gap={0.5} sx={{ ml: 'auto', mr: -1 }}>
        {refund > 0 ? (
          <Typography variant="bodyStrong" sx={{ px: 1, ...tabularNums }}>
            {fmtMoney(charge.amount)}
          </Typography>
        ) : (
          <EditableMoney label={`Amount for ${charge.merchant}`} value={charge.amount} onChange={(amount) => desk.setAmount(charge, amount)} precise weight={600} />
        )}
        <IconButton size="small" aria-label={`More actions for ${charge.merchant}`} aria-haspopup="menu" aria-expanded={anchor != null} onClick={(e) => setAnchor(e.currentTarget)}>
          <MoreHorizIcon fontSize="small" />
        </IconButton>
      </Row>
      {below && <Box sx={{ width: '100%' }}>{below}</Box>}
      <Menu
        anchorEl={anchor}
        open={anchor != null}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem onClick={choose(() => desk.tell([charge]))}>{charge.note ? 'Change the note' : 'Tell your agent'}</MenuItem>
        {!refundExpected && <MenuItem onClick={choose(() => desk.expectRefund(charge))}>Expecting a refund</MenuItem>}
        {originalAmount != null && refund === 0 && (
          <MenuItem onClick={choose(() => desk.setAmount(charge, originalAmount))}>Revert to {fmtMoney(originalAmount)}</MenuItem>
        )}
        <MenuItem onClick={choose(() => desk.remove(charge))} sx={{ color: 'error.main' }}>
          Delete
        </MenuItem>
      </Menu>
    </ListRow>
  )
}
