'use client'

import Box from '@mui/material/Box'
import Dialog from '@mui/material/Dialog'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import CloseIcon from '@mui/icons-material/Close'
import { HOVER } from '@/lib/sx'
import { icon, space } from '@/lib/tokens'
import { Row } from '../layout/Flex'

export function AppDialog({
  open,
  onClose,
  onExited,
  title,
  subtitle,
  width = 440,
  children,
}: {
  open: boolean
  onClose: () => void
  onExited?: () => void
  title: string
  subtitle?: string
  width?: number
  children: React.ReactNode
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      slotProps={{
        transition: { onExited },
        paper: {
          sx: {
            width,
            maxHeight: 'calc(100vh - 48px)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          },
        },
      }}
    >
      <Row align="start" justify="between" sx={{ px: space.dialogInset, pt: 2.5, pb: 1.75, flex: 'none' }}>
        <Box>
          <Typography variant="title" component="h2">
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body" sx={{ mt: 0.5, color: 'text.tertiary' }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        <IconButton
          onClick={onClose}
          aria-label="Close"
          sx={{
            color: 'text.disabled',
            mt: -0.25,
            mr: -0.75,
            '&:hover': { bgcolor: 'transparent' },
            [HOVER]: { '&:hover': { bgcolor: 'hover.control', color: 'text.secondary' } },
          }}
        >
          <CloseIcon sx={{ fontSize: icon.lg }} />
        </IconButton>
      </Row>
      {children}
    </Dialog>
  )
}
