'use client'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { AppDialog, Row } from '@/components/ui'
import { fmtMoney } from '@/lib/format'
import { space } from '@/lib/tokens'

export function DeleteTransactionDialog({
  merchant,
  amount,
  onConfirm,
  open,
  onClose,
  onExited,
}: {
  merchant: string
  amount: number
  onConfirm: () => void
  open: boolean
  onClose: () => void
  onExited: () => void
}) {
  return (
    <AppDialog open={open} onClose={onClose} onExited={onExited} title="Delete this charge?" width={400}>
      <Box sx={{ px: space.dialogInset, pb: 0.5 }}>
        <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
          <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
            {merchant}
          </Box>{' '}
          for {fmtMoney(amount)} will be permanently deleted. This cannot be undone.
        </Typography>
      </Box>
      <Row justify="end" gap={1.25} sx={{ px: space.dialogInset, pt: 2, pb: 2.5 }}>
        <Button variant="subtle" size="small" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          size="small"
          onClick={() => {
            onClose()
            onConfirm()
          }}
        >
          Delete
        </Button>
      </Row>
    </AppDialog>
  )
}
