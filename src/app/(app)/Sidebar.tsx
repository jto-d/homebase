'use client'

import Box from '@mui/material/Box'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Row, Stack } from '@/components/ui'
import { COARSE, HOVER, tabularNums, TOUCH_SIZE } from '@/lib/sx'
import { icon, motion, radius, shadow } from '@/lib/tokens'
import { AccountMenu } from './AccountMenu'
import { useHousehold } from './HouseholdContext'
import { focusRing, SETTINGS_ITEM, SIDEBAR_ITEMS } from './navItems'
import { TOGGLE_ID, useSidebar } from './SidebarContext'
import { SidebarToggle } from './SidebarToggle'

function SidebarLink({ href, label, Icon, count = 0 }: (typeof SIDEBAR_ITEMS)[number] & { count?: number }) {
  const active = usePathname() === href
  const { floating, dismiss } = useSidebar()
  const activeColor = floating ? 'sidebar.floatingActive' : 'sidebar.active'
  const hoverColor = floating ? 'sidebar.floatingActive' : 'sidebar.hover'
  return (
    <Box
      component={Link}
      href={href}
      onClick={dismiss}
      aria-current={active ? 'page' : undefined}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        minHeight: 30,
        [COARSE]: { minHeight: TOUCH_SIZE },
        px: 1,
        borderRadius: radius.inner,
        typography: 'body',
        color: active ? 'text.primary' : 'sidebar.text',
        textDecoration: 'none',
        bgcolor: active ? activeColor : 'transparent',
        boxShadow: active && !floating ? shadow.raised : 'none',
        transition: `background-color ${motion.fast}, color ${motion.fast}`,
        [HOVER]: { '&:hover': { bgcolor: active ? activeColor : hoverColor, color: 'text.primary' } },
        '&:active': { bgcolor: activeColor },
        '@media (forced-colors: active)': { outline: active ? '1px solid' : 'none' },
        ...focusRing,
      }}
    >
      <Icon sx={{ fontSize: icon.md }} />
      {label}
      {count > 0 && (
        <Box component="span" sx={{ ml: 'auto', typography: 'label', ...tabularNums }}>
          {count}
        </Box>
      )}
    </Box>
  )
}

export function Sidebar() {
  const { waitingCount } = useHousehold()
  const { open, floating, dismiss } = useSidebar()
  if (!open) return null

  const nav = (
    <Stack
      component="nav"
      aria-label="Main"
      gap={0.25}
      sx={{
        display: { xs: 'none', md: 'flex' },
        flex: 'none',
        width: 228,
        px: 1,
        pt: 1.25,
        pb: 0.5,
        overflowY: 'auto',
        ...(floating && {
          position: 'fixed',
          top: 8,
          bottom: 8,
          left: 8,
          zIndex: 'drawer',
          borderRadius: radius.card,
          bgcolor: 'sidebar.floating',
          backdropFilter: 'blur(24px) saturate(1.5)',
          boxShadow: shadow.floating,
          '@media (prefers-reduced-transparency: reduce), (prefers-contrast: more)': { bgcolor: 'background.paper', backdropFilter: 'none' },
        }),
      }}
    >
      <Row justify="between" sx={{ mb: 1.25 }}>
        <AccountMenu wide />
        <SidebarToggle id={TOGGLE_ID} hoverColor={floating ? 'sidebar.floatingActive' : 'sidebar.hover'} />
      </Row>
      {SIDEBAR_ITEMS.map((item) => (
        <SidebarLink key={item.href} {...item} count={item.href === '/briefing' ? waitingCount : 0} />
      ))}
      <Box sx={{ mt: 'auto', pt: 2 }}>
        <SidebarLink {...SETTINGS_ITEM} />
      </Box>
    </Stack>
  )
  return floating ? <ClickAwayListener onClickAway={dismiss}>{nav}</ClickAwayListener> : nav
}
