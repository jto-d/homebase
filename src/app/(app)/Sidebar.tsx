'use client'

import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { radius } from '@/lib/tokens'

export const SIDEBAR_WIDTH = 200

/** Only routes that exist. A feature brief adds its own line when it lands. */
const NAV_ITEMS = [
  { href: '/budget', label: 'Budget' },
  { href: '/briefing', label: 'Briefing' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/accounts', label: 'Accounts' },
  { href: '/split', label: 'Split' },
  { href: '/settings', label: 'Settings' },
]

/** `/` only matches exactly; everything else also matches its subroutes. */
function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/')
}

export function Sidebar() {
  const pathname = usePathname()

  return (
    <List
      component="nav"
      disablePadding
      sx={{
        width: SIDEBAR_WIDTH,
        flex: 'none',
        p: 1.5,
        borderRight: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      {NAV_ITEMS.map(({ href, label }) => {
        const active = isActive(pathname, href)
        return (
          <ListItemButton
            key={href}
            component={Link}
            href={href}
            selected={active}
            sx={{ borderRadius: radius.control, color: active ? 'primary.main' : 'text.secondary' }}
          >
            <ListItemText
              primary={label}
              slotProps={{ primary: { sx: { typography: 'bodyStrong', fontWeight: active ? 600 : 500 } } }}
            />
          </ListItemButton>
        )
      })}
    </List>
  )
}
