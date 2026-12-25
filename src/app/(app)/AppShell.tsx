'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Box from '@mui/material/Box'
import { Backdrop } from '@/components/Backdrop'
import { PageSpinner } from '@/components/PageSpinner'
import { Row } from '@/components/ui'
import { budgetStartOf } from '@/lib/date'
import { SOLID } from '@/lib/sx'
import { radius, shadow } from '@/lib/tokens'
import type { HouseholdData } from '@/server/household'
import type { Bank } from '@/server/plaid'
import { AccountMenu } from './AccountMenu'
import { HouseholdProvider } from './HouseholdContext'
import { focusRing } from './navItems'
import { Sidebar } from './Sidebar'
import { SidebarProvider, useSidebar } from './SidebarContext'
import { TabBar } from './TabBar'
import { useBankSync } from './useBankSync'

const noChanges = () => () => {}

function PhoneHeader() {
  return (
    <Row component="header" justify="between" sx={{ display: { md: 'none' }, height: 56, px: 2.5 }}>
      <Box
        component={Link}
        href="/briefing"
        sx={{ typography: 'panelTitle', color: 'text.primary', textDecoration: 'none', py: 1.5, borderRadius: radius.control, ...focusRing }}
      >
        Homebase
      </Box>
      <AccountMenu />
    </Row>
  )
}

function Sheet({ children }: { children: React.ReactNode }) {
  const { open, floating } = useSidebar()
  const pathname = usePathname()
  const sheet = useRef<HTMLElement>(null)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const update = () => setScrolled((sheet.current?.scrollTop ?? 0) + window.scrollY > 0)
    window.addEventListener('scroll', update, { capture: true, passive: true })
    return () => window.removeEventListener('scroll', update, { capture: true })
  }, [])

  useEffect(() => {
    sheet.current?.scrollTo(0, 0)
    sheet.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <Box
      ref={sheet}
      component="main"
      tabIndex={-1}
      data-scrolled={scrolled || undefined}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        minWidth: 0,
        ml: { md: open && !floating ? 0 : 1 },
        bgcolor: 'background.sheet',
        [SOLID]: { bgcolor: 'background.paper' },
        borderBottomLeftRadius: { md: radius.card },
        borderBottomRightRadius: { md: radius.card },
        borderTopLeftRadius: { xs: radius.sheet, md: radius.card },
        borderTopRightRadius: { xs: radius.sheet, md: radius.card },
        boxShadow: shadow.sheet,
        overflow: { xs: 'clip', md: 'hidden auto' },
        scrollPaddingTop: 'calc(var(--page-bar) + 40px)',
        outline: 'none',
      }}
    >
      {children}
    </Box>
  )
}

export function AppShell({
  data,
  waiting,
  banks,
  children,
}: {
  data: HouseholdData
  waiting: number
  banks: Bank[]
  children: React.ReactNode
}) {
  const inBrowser = useSyncExternalStore(noChanges, () => true, () => false)
  const syncing = useBankSync(banks)

  if (!inBrowser) {
    return (
      <Box sx={{ pt: 8 }}>
        <PageSpinner />
      </Box>
    )
  }

  const members = data.household.members
  const me = members.find((m) => m.id === data.meId)!
  const partner = members.find((m) => m.id !== me.id) ?? null

  return (
    <HouseholdProvider
      value={{
        me,
        partner,
        members,
        budgetStart: budgetStartOf(data.household),
        waitingCount: waiting,
        banks,
        syncing,
      }}
    >
      <SidebarProvider>
        <Backdrop />
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            minHeight: '100dvh',
            height: { md: '100dvh' },
            pb: { xs: 'var(--tab-bar-height)', md: 1 },
            pt: { md: 1 },
            pr: { md: 1 },
          }}
        >
          <Sidebar />
          <PhoneHeader />
          <Sheet>{children}</Sheet>
          <TabBar />
        </Box>
      </SidebarProvider>
    </HouseholdProvider>
  )
}
