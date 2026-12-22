'use client'

import { useSyncExternalStore } from 'react'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Link from 'next/link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { MemberAvatar } from '@/components/MemberAvatar'
import type { HouseholdData } from '@/server/household'
import { HouseholdProvider } from './HouseholdContext'
import { Sidebar } from './Sidebar'

const noChanges = () => () => {}

/**
 * Persistent app chrome. Stays mounted across route changes, so every page shares
 * the household through context.
 */
export function AppShell({ data, children }: { data: HouseholdData; children: React.ReactNode }) {
  // ponytail: pages render in the browser only, because they read the clock
  // ("11 days to go") and the server's may be on another day, which breaks
  // hydration. Pass the viewer's date down if first paint ever needs to be faster.
  const inBrowser = useSyncExternalStore(noChanges, () => true, () => false)

  if (!inBrowser) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  const members = data.household.members
  const me = members.find((m) => m.id === data.meId) ?? members[0]
  const partner = members.find((m) => m.id !== me.id) ?? null
  const { budgetStartYear, budgetStartMonth } = data.household
  const budgetStart =
    budgetStartYear != null && budgetStartMonth != null
      ? { year: budgetStartYear, month: budgetStartMonth }
      : null

  return (
    <HouseholdProvider
      value={{
        me,
        partner,
        members,
        budgetStart,
      }}
    >
      <Stack sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
        <Stack
          direction="row"
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 3,
            py: 2,
            borderBottom: '1px solid',
            borderColor: 'divider',
            bgcolor: '#fff',
          }}
        >
          <Typography
            component={Link}
            href="/budget"
            variant="h6"
            sx={{ fontWeight: 700, color: 'primary.main', textDecoration: 'none' }}
          >
            Homebase
          </Typography>
          {/* Navigation lives in the sidebar; the bar keeps identity only. */}
          <MemberAvatar member={me} size={28} />
        </Stack>
        <Stack direction="row" sx={{ flex: 1 }}>
          <Sidebar />
          <Box component="main" sx={{ flex: 1, minWidth: 0, p: 3 }}>
            {children}
          </Box>
        </Stack>
      </Stack>
    </HouseholdProvider>
  )
}
