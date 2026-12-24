'use client'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { AppDialog, Row } from '@/components/ui'
import { fmtNet } from '@/lib/format'
import { space } from '@/lib/tokens'
import type { Account } from '@/server/accounts'

export function DeleteAccountDialog({
  account,
  onConfirm,
  open,
  onClose,
  onExited,
}: {
  account: Account
  onConfirm: () => void
  open: boolean
  onClose: () => void
  onExited: () => void
}) {
  return (
    <AppDialog open={open} onClose={onClose} onExited={onExited} title="Delete this account?" width={400}>
      <Box sx={{ px: space.dialogInset, pb: 0.5 }}>
        <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
          <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
            {account.name}
          </Box>{' '}
          and its {fmtNet(account.balance)} balance will leave your net worth. This cannot be undone.
        </Typography>
      </Box>
      <Row justify="end" gap={1.25} sx={{ px: space.dialogInset, pt: 2, pb: 2.5 }}>
        <Button variant="subtle" size="small" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="contained" color="error" size="small" onClick={onConfirm}>
          Delete account
        </Button>
      </Row>
    </AppDialog>
  )
}
