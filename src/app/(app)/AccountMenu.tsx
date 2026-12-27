'use client'

import { useState } from 'react'
import { signOut } from 'next-auth/react'
import Link from 'next/link'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { MemberAvatar } from '@/components/MemberAvatar'
import { Row } from '@/components/ui'
import { COARSE, HOVER, TOUCH_SIZE } from '@/lib/sx'
import { icon, motion, radius } from '@/lib/tokens'
import { useHousehold } from './HouseholdContext'
import { focusRing } from './navItems'
import { useSidebar } from './SidebarContext'

export function AccountMenu({ wide = false }: { wide?: boolean }) {
  const { me, partner } = useHousehold()
  const { floating, dismiss } = useSidebar()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const close = () => setAnchor(null)
  const side = wide ? 'left' : 'right'
  const opens = {
    'aria-haspopup': 'menu' as const,
    'aria-expanded': anchor != null,
    onClick: (e: React.MouseEvent<HTMLElement>) => setAnchor(e.currentTarget),
  }

  return (
    <>
      {wide ? (
        <Row
          component="button"
          gap={1}
          {...opens}
          sx={{
            height: 32,
            [COARSE]: { height: TOUCH_SIZE },
            pl: 0.75,
            pr: 0.75,
            border: 0,
            borderRadius: radius.inner,
            bgcolor: 'transparent',
            fontFamily: 'inherit',
            typography: 'body',
            fontWeight: 600,
            color: 'text.primary',
            cursor: 'pointer',
            transition: `background-color ${motion.fast}`,
            [HOVER]: { '&:hover': { bgcolor: floating ? 'sidebar.floatingActive' : 'sidebar.hover' } },
            '&:active': { bgcolor: floating ? 'sidebar.floatingActive' : 'sidebar.active' },
            ...focusRing,
          }}
        >
          <Box component="span" aria-hidden sx={{ display: 'flex' }}>
            <MemberAvatar member={me} size={20} />
            {partner && (
              <Box component="span" sx={{ ml: -0.75 }}>
                <MemberAvatar member={partner} size={20} />
              </Box>
            )}
          </Box>
          <Row component="span" gap={0.25}>
            Homebase
            <ExpandMoreIcon sx={{ fontSize: icon.md }} />
          </Row>
        </Row>
      ) : (
        <IconButton aria-label="Your account" {...opens} sx={{ width: 44, height: 44, ml: 'auto', mr: -1 }}>
          <MemberAvatar member={me} size={28} />
        </IconButton>
      )}
      <Menu
        anchorEl={anchor}
        open={anchor != null}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: side }}
        transformOrigin={{ vertical: 'top', horizontal: side }}
        slotProps={{ paper: { sx: { minWidth: 180 } } }}
      >
        <MenuItem
          component={Link}
          href="/settings"
          onClick={() => {
            close()
            dismiss()
          }}
        >
          Settings
        </MenuItem>
        <MenuItem onClick={() => signOut({ callbackUrl: '/login' })}>Sign out</MenuItem>
      </Menu>
    </>
  )
}
