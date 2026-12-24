'use client'

import Box from '@mui/material/Box'
import useScrollTrigger from '@mui/material/useScrollTrigger'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Row } from '@/components/ui'
import { COARSE, HOVER, tabularNums, TOUCH_SIZE } from '@/lib/sx'
import { motion, radius } from '@/lib/tokens'
import { AccountMenu } from './AccountMenu'
import { useHousehold } from './HouseholdContext'
import { focusRing, NAV_ITEMS } from './navItems'

export function TopNav({ width }: { width: number }) {
  const pathname = usePathname()
  const { waitingCount: waiting } = useHousehold()
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 0 })

  return (
    <Box
      component="header"
      sx={{
        position: { xs: 'static', md: 'sticky' },
        top: 0,
        zIndex: 'appBar',
        px: { xs: 2, sm: 3 },
        bgcolor: 'background.default',
        borderBottom: '1px solid',
        borderColor: scrolled ? 'divider' : 'transparent',
        transition: `border-color ${motion.fast}`,
      }}
    >
      <Row sx={{ height: 60, maxWidth: width, mx: 'auto' }}>
        <Box
          component={Link}
          href="/briefing"
          sx={{ typography: 'panelTitle', color: 'text.primary', textDecoration: 'none', py: 1.5, borderRadius: radius.control, ...focusRing }}
        >
          Homebase
        </Box>
        <Box component="nav" aria-label="Main" sx={{ display: { xs: 'none', md: 'flex' }, gap: 0.25, ml: 3 }}>
          {NAV_ITEMS.map(({ href, label }) => {
            const active = pathname === href
            return (
              <Box
                key={href}
                component={Link}
                href={href}
                aria-current={active ? 'page' : undefined}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.75,
                  height: 40,
                  [COARSE]: { height: TOUCH_SIZE },
                  px: 1.5,
                  borderRadius: radius.control,
                  typography: 'bodyStrong',
                  fontWeight: 500,
                  textDecoration: 'none',
                  color: active ? 'text.primary' : 'text.tertiary',
                  transition: `color ${motion.fast}`,
                  [HOVER]: { '&:hover': { color: 'text.primary' } },
                  '&:active': { color: 'text.primary' },
                  ...focusRing,
                }}
              >
                {label}
                {href === '/briefing' && waiting > 0 && (
                  <Box component="span" sx={{ typography: 'label', color: 'text.tertiary', ...tabularNums }}>
                    {waiting}
                  </Box>
                )}
              </Box>
            )
          })}
        </Box>
        <AccountMenu />
      </Row>
    </Box>
  )
}
