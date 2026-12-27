'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import AddIcon from '@mui/icons-material/AddOutlined'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import { Row } from '@/components/ui'
import { COARSE, glassBlur, TOUCH_SIZE } from '@/lib/sx'
import { icon, motion, radius } from '@/lib/tokens'
import { TOGGLE_ID, useSidebar } from './SidebarContext'
import { SidebarToggle } from './SidebarToggle'

interface MenuAction {
  label: string
  disabled?: boolean
  onClick: () => void
}

interface PageHeaderProps {
  heading: React.ReactNode
  people?: React.ReactNode
  menu?: MenuAction[]
  add?: { label: string; onClick: () => void }
}

export function PageHeader({ heading, people, menu, add }: PageHeaderProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const { open, floating } = useSidebar()

  return (
    <Row
      gap={0.75}
      sx={{
        flexWrap: { xs: 'wrap', md: 'nowrap' },
        position: { md: 'sticky' },
        top: 0,
        zIndex: 2,
        flex: 'none',
        minHeight: { xs: 52, md: 'var(--page-bar)' },
        py: { xs: 0.5, md: 0 },
        px: 2.5,
        transition: `background-color ${motion.fast}`,
        '[data-scrolled] &': glassBlur,
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      {(!open || floating) && (
        <Box sx={{ display: { xs: 'none', md: 'flex' }, ml: -1, mr: 0.5 }}>
          <SidebarToggle id={open ? undefined : TOGGLE_ID} hoverColor="hover.control" />
        </Box>
      )}
      <Row sx={{ minWidth: 0, minHeight: { xs: 44, md: 0 } }}>{heading}</Row>
      {people && (
        <Box sx={{ order: { xs: 1, md: 0 }, width: { xs: '100%', md: 'auto' }, ml: { md: 'auto' }, pb: { xs: 1, md: 0 } }}>{people}</Box>
      )}
      {(menu || add) && (
        <Row sx={{ gap: 0.75, ml: { xs: 'auto', md: people ? 0 : 'auto' } }}>
          {menu && (
            <>
              <IconButton
                aria-label="More actions"
                aria-haspopup="menu"
                aria-expanded={anchor != null}
                onClick={(e) => setAnchor(e.currentTarget)}
                sx={{ width: 28, height: 28, borderRadius: radius.inner, color: 'text.secondary', mr: { md: add ? 0 : -0.75 }, [COARSE]: { mr: add ? 0 : -1.25 } }}
              >
                <MoreHorizIcon sx={{ fontSize: icon.xl }} />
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
              size="small"
              aria-label={add.label}
              startIcon={<AddIcon />}
              onClick={add.onClick}
              sx={{
                minWidth: { xs: 28, sm: 64 },
                px: { xs: 0, sm: 1.25 },
                [COARSE]: { minWidth: TOUCH_SIZE },
                '& .MuiButton-startIcon': { mr: { xs: 0, sm: 0.75 }, ml: { xs: 0, sm: -0.5 } },
              }}
            >
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                {add.label}
              </Box>
            </Button>
          )}
        </Row>
      )}
    </Row>
  )
}
