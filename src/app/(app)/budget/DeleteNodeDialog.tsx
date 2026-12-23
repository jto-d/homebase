'use client'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { AppDialog, Row } from '@/components/ui'
import { space } from '@/lib/tokens'

export interface PendingDelete {
  id: string
  label: string
  childCount: number
}

/**
 * Confirms deleting a node and everything under it. Used at every depth — a
 * line item takes nothing with it, a group can take a dozen rows.
 */
export function DeleteNodeDialog({
  node,
  onConfirm,
  onClose,
}: {
  node: PendingDelete | null
  onConfirm: () => void
  onClose: () => void
}) {
  if (!node) return null

  const bold = (text: string) => (
    <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
      {text}
    </Box>
  )

  return (
    <AppDialog open onClose={onClose} title="Delete this?" width={400}>
      <Box sx={{ px: space.dialogInset, pb: 0.5 }}>
        <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
          {bold(node.label)}
          {node.childCount > 0 && (
            <>
              {' '}and{' '}
              {bold(node.childCount === 1 ? '1 item inside it' : `${node.childCount} items inside it`)}
            </>
          )}{' '}
          will be permanently deleted. This cannot be undone.
        </Typography>
      </Box>
      <Row justify="end" gap={1.25} sx={{ px: space.dialogInset, pt: 2, pb: 2.5 }}>
        <Button variant="subtle" size="small" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="contained" color="error" size="small" onClick={onConfirm}>
          Delete
        </Button>
      </Row>
    </AppDialog>
  )
}
