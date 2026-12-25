'use client'

import Badge from '@mui/material/Badge'
import Box from '@mui/material/Box'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { tabularNums } from '@/lib/sx'
import { icon } from '@/lib/tokens'
import { useHousehold } from './HouseholdContext'
import { focusRing, TAB_ITEMS } from './navItems'

export function TabBar() {
  const pathname = usePathname()
  const { waitingCount: waiting } = useHousehold()

  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{
        display: { xs: 'grid', md: 'none' },
        gridTemplateColumns: 'repeat(5, 1fr)',
        position: 'fixed',
        insetInline: 0,
        bottom: 0,
        zIndex: 'appBar',
        height: 'var(--tab-bar-height)',
        bgcolor: 'background.paper',
        borderTop: '1px solid',
        borderColor: 'divider',
      }}
    >
      {TAB_ITEMS.map(({ href, label, Icon }) => {
        const active = pathname === href
        return (
          <Box
            key={href}
            component={Link}
            href={href}
            aria-current={active ? 'page' : undefined}
            sx={{
              display: 'grid',
              justifyItems: 'center',
              alignContent: 'center',
              gap: 0.5,
              typography: 'note',
              textDecoration: 'none',
              color: active ? 'text.primary' : 'text.tertiary',
              '&:active': { color: 'text.primary' },
              ...focusRing,
            }}
          >
            <Badge
              max={999}
              badgeContent={href === '/briefing' && waiting > 0 ? waiting : null}
              slotProps={{ badge: { sx: { bgcolor: 'text.primary', color: 'background.paper', typography: 'note', ...tabularNums } } }}
            >
              <Icon sx={{ fontSize: icon.xl }} />
            </Badge>
            {label}
          </Box>
        )
      })}
    </Box>
  )
}
