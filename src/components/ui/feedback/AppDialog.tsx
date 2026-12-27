'use client'

import { useId } from 'react'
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
  const titleId = useId()
  return (
    <Dialog
      aria-labelledby={titleId}
      open={open}
      onClose={onClose}
      maxWidth={false}
      slotProps={{
        transition: { onExited },
        paper: {
          sx: {
            width,
            maxHeight: 'calc(100dvh - 48px)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            '& > form': { mt: -0.75, pt: 1.25, minHeight: 0, overflowY: 'auto' },
          },
        },
      }}
    >
      <Row align="start" justify="between" sx={{ px: space.dialogInset, pt: 2.5, pb: 1.75, flex: 'none' }}>
        <Box>
          <Typography id={titleId} variant="title" component="h2">
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body" sx={{ mt: 0.5, color: 'text.secondary' }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        <IconButton
          onClick={onClose}
          aria-label="Close"
          sx={{
            color: 'text.secondary',
            mt: -0.25,
            mr: -0.75,
            '&:hover': { bgcolor: 'transparent' },
            [HOVER]: { '&:hover': { bgcolor: 'hover.control' } },
          }}
        >
          <CloseIcon sx={{ fontSize: icon.lg }} />
        </IconButton>
      </Row>
      {children}
    </Dialog>
  )
}
