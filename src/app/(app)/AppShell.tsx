'use client'

import { useSyncExternalStore } from 'react'
import Box from '@mui/material/Box'
import { PageSpinner } from '@/components/PageSpinner'
import { budgetStartOf } from '@/lib/date'
import type { HouseholdData } from '@/server/household'
import type { Bank } from '@/server/plaid'
import { HouseholdProvider } from './HouseholdContext'
import { TabBar } from './TabBar'
import { TopNav } from './TopNav'
import { useBankSync } from './useBankSync'

const PAGE_WIDTH = 1080
const noChanges = () => () => {}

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
      <Box sx={{ minHeight: '100dvh', pb: 'var(--tab-bar-height)', bgcolor: 'background.default' }}>
        <TopNav width={PAGE_WIDTH} />
        <Box component="main" sx={{ px: { xs: 2, sm: 3 }, pt: { xs: 1, sm: 2.5 }, pb: 6, '& h1': { typography: { xs: 'title', sm: 'pageTitle' } } }}>
          <Box sx={{ maxWidth: PAGE_WIDTH, mx: 'auto' }}>{children}</Box>
        </Box>
        <TabBar />
      </Box>
    </HouseholdProvider>
  )
}
