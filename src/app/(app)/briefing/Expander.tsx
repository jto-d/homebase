'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Collapse from '@mui/material/Collapse'
import { Chevron, ExitList, Row, SurfaceCard } from '@/components/ui'

export function Expander({
  count,
  startOpen = false,
  actions,
  children,
}: {
  count: number
  startOpen?: boolean
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(startOpen)
  return (
    <Box>
      <Row gap={0.5} wrap sx={{ ml: -1.25 }}>
        <Button
          variant="subtle"
          size="small"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          sx={{ minWidth: 0 }}
          endIcon={<Chevron open={open} />}
        >
          {open ? 'Hide' : count === 1 ? 'Show it' : `Show all ${count}`}
        </Button>
        {actions}
      </Row>
      <Collapse in={open} mountOnEnter>
        <Box sx={{ pt: 1 }}>
          <SurfaceCard>
            <ExitList grow>{children}</ExitList>
          </SurfaceCard>
        </Box>
      </Collapse>
    </Box>
  )
}
