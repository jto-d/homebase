'use client'

import { useState } from 'react'
import { signOut } from 'next-auth/react'
import Link from 'next/link'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { MemberAvatar } from '@/components/MemberAvatar'
import { useHousehold } from './HouseholdContext'

export function AccountMenu() {
  const { me } = useHousehold()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const close = () => setAnchor(null)

  return (
    <>
      <IconButton
        aria-label="Your account"
        aria-haspopup="menu"
        aria-expanded={anchor != null}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{ width: 44, height: 44, ml: 'auto', mr: -1 }}
      >
        <MemberAvatar member={me} size={28} />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={anchor != null}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 180 } } }}
      >
        <MenuItem component={Link} href="/settings" onClick={close}>
          Settings
        </MenuItem>
        <MenuItem onClick={() => signOut({ callbackUrl: '/login' })}>Sign out</MenuItem>
      </Menu>
    </>
  )
}
