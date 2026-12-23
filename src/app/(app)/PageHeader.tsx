'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import AddIcon from '@mui/icons-material/AddOutlined'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import { Row } from '@/components/ui'
import { icon } from '@/lib/tokens'

interface MenuAction {
  label: string
  disabled?: boolean
  onClick: () => void
}

interface PageHeaderProps {
  heading: React.ReactNode
  people?: React.ReactNode
  menu?: MenuAction[]
  busy?: string | false
  add?: { label: string; onClick: () => void }
}

export function PageHeader({ heading, people, menu, busy, add }: PageHeaderProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

  return (
    <Row justify="between" gap={0.5} wrap sx={{ minHeight: 40 }}>
      {heading}
      {people && (
        <Box sx={{ order: { xs: 1, sm: 0 }, width: { xs: '100%', sm: 'auto' }, ml: { xs: -1.25, sm: 'auto' } }}>{people}</Box>
      )}
      <Row sx={{ gap: { xs: 0, sm: 0.75 } }}>
        {menu && (
          <>
            <IconButton
              aria-label={busy || 'More actions'}
              aria-haspopup="menu"
              aria-expanded={anchor != null}
              onClick={(e) => setAnchor(e.currentTarget)}
              sx={{ width: 40, height: 40, mr: add ? 0 : -1.25, color: 'text.secondary' }}
            >
              {busy ? <CircularProgress size={16} color="inherit" /> : <MoreHorizIcon sx={{ fontSize: icon.xl }} />}
            </IconButton>
            <Menu
              anchorEl={anchor}
              open={anchor != null}
              onClose={() => setAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
              {menu.map(({ label, disabled, onClick }) => (
                <MenuItem
                  key={label}
                  disabled={disabled}
                  onClick={() => {
                    setAnchor(null)
                    onClick()
                  }}
                >
                  {label}
                </MenuItem>
              ))}
            </Menu>
          </>
        )}
        {add && (
          <Button
            variant="contained"
            aria-label={add.label}
            startIcon={<AddIcon />}
            onClick={add.onClick}
            sx={{
              height: { xs: 40, sm: 36 },
              minWidth: { xs: 40, sm: 64 },
              px: { xs: 0, sm: 2 },
              '& .MuiButton-startIcon': { mr: { xs: 0, sm: 1 }, ml: { xs: 0, sm: -0.5 } },
            }}
          >
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
              {add.label}
            </Box>
          </Button>
        )}
      </Row>
    </Row>
  )
}
