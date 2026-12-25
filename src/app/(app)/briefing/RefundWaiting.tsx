'use client'

import { useState } from 'react'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import { ListRow, Row, Stack } from '@/components/ui'
import { fmtDay, fmtMoney } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import type { ExpectedRefund } from '@/server/refunds'

export function RefundWaiting({
  charge,
  last,
  onFinish,
}: {
  charge: ExpectedRefund
  last: boolean
  onFinish: (arrived: boolean) => void
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const finish = (arrived: boolean) => () => {
    setAnchor(null)
    onFinish(arrived)
  }
  const part = charge.expected < charge.bill ? ` · Part of ${fmtMoney(charge.bill)}` : ''
  return (
    <ListRow last={last} gap={1.5}>
      <Stack gap={0.25} sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="bodyStrong">{charge.merchant}</Typography>
        <Typography variant="label" sx={{ color: 'text.secondary', ...tabularNums }}>
          Bought {fmtDay(charge.date)}{part}
        </Typography>
      </Stack>
      <Row gap={1} sx={{ mr: -1 }}>
        <Typography variant="bodyStrong" sx={tabularNums}>
          {fmtMoney(charge.expected)}
        </Typography>
        <IconButton
          size="small"
          aria-label={`More actions for the ${charge.merchant} refund`}
          aria-haspopup="menu"
          aria-expanded={anchor != null}
          onClick={(e) => setAnchor(e.currentTarget)}
        >
          <MoreHorizIcon fontSize="small" />
        </IconButton>
      </Row>
      <Menu
        anchorEl={anchor}
        open={anchor != null}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem onClick={finish(true)}>It arrived</MenuItem>
        <MenuItem onClick={finish(false)}>It isn’t coming</MenuItem>
      </Menu>
    </ListRow>
  )
}
