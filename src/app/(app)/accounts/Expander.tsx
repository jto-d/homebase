import { useState } from 'react'
import Box from '@mui/material/Box'
import Collapse from '@mui/material/Collapse'
import { Chevron } from '@/components/ui'
import { HOVER, tabularNums } from '@/lib/sx'
import { focusRing } from '../navItems'

export function Expander({
  title,
  value,
  startOpen = false,
  children,
}: {
  title: string
  value?: React.ReactNode
  startOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(startOpen)
  return (
    <Box component="section" aria-label={title} sx={{ borderTop: '1px solid', borderColor: 'divider' }}>
      <Box
        component="button"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          width: '100%',
          minHeight: 48,
          px: 2.5,
          border: 0,
          bgcolor: 'transparent',
          color: 'text.secondary',
          fontFamily: 'inherit',
          typography: 'label',
          textAlign: 'start',
          cursor: 'pointer',
          touchAction: 'manipulation',
          [HOVER]: { '&:hover': { bgcolor: 'hover.row' } },
          '&:active': { bgcolor: 'hover.control' },
          ...tabularNums,
          ...focusRing,
        }}
      >
        <Box component="span" sx={{ flex: 1 }}>
          {title}
        </Box>
        {value}
        <Chevron open={open} />
      </Box>
      <Collapse in={open} unmountOnExit>
        {children}
      </Collapse>
    </Box>
  )
}
