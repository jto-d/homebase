'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import ExpandMoreIcon from '@mui/icons-material/ExpandMoreOutlined'
import { Row, SurfaceCard } from '@/components/ui'
import { motion } from '@/lib/tokens'

/** A "Show all 12" button and the rows it reveals. */
export function Expander({
  count,
  startOpen = false,
  actions,
  children,
}: {
  count: number
  startOpen?: boolean
  /** Buttons beside the toggle. */
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(startOpen)
  return (
    <>
      <Row gap={0.5} wrap sx={{ ml: -2 }}>
        <Button
          variant="subtle"
          size="small"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          sx={{ minWidth: 0 }}
          endIcon={
            <ExpandMoreIcon
              sx={{
                transform: open ? 'rotate(180deg)' : 'none',
                transition: `transform ${motion.fast}`,
                '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
              }}
            />
          }
        >
          {open ? 'Hide' : count === 1 ? 'Show it' : `Show all ${count}`}
        </Button>
        {actions}
      </Row>
      {open && <SurfaceCard>{children}</SurfaceCard>}
    </>
  )
}
