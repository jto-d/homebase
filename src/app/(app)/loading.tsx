'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { MonthStepper } from '@/components/MonthStepper'
import { Stack } from '@/components/ui'
import { monthFromParams } from '@/lib/date'
import { useHousehold } from './HouseholdContext'
import { navLabel } from './navItems'
import { PageHeader } from './PageHeader'
import { PageSkeleton } from './PageSkeleton'
import { PersonSwitch } from './PersonSwitch'

const EVERYONE = 'everyone'
const BY_MONTH = ['/budget', '/transactions', '/split']
const BY_PERSON = ['/briefing', '/budget']
const FOR_EVERYONE = ['/transactions', '/accounts', '/subscriptions']
const WITH_MENU = ['/budget', '/transactions']
const ADDS: Record<string, string> = {
  '/transactions': 'Add charge',
  '/accounts': 'Add account',
  '/subscriptions': 'Add subscription',
}

const ignore = () => {}

export default function Loading() {
  const path = usePathname()
  const params = Object.fromEntries(useSearchParams())
  const { me, partner, members, budgetStart } = useHousehold()
  const title = navLabel(path)
  const everyone = FOR_EVERYONE.includes(path) ? EVERYONE : undefined
  const person = members.find((m) => m.id === params.ownerId)?.id ?? everyone ?? me.id

  return (
    <Box component="output" aria-label={`Loading ${title}`} sx={{ display: 'flex', flex: 1 }}>
      <Stack inert sx={{ flex: 1, minWidth: 0 }}>
        <PageHeader
          heading={
            BY_MONTH.includes(path) ? (
              <MonthStepper title={title} value={monthFromParams(params)} onChange={ignore} min={budgetStart} />
            ) : (
              <Typography variant="pageTitle">{title}</Typography>
            )
          }
          people={
            partner &&
            (everyone || BY_PERSON.includes(path)) && <PersonSwitch value={person} onChange={ignore} everyone={everyone} />
          }
          menu={WITH_MENU.includes(path) ? [] : undefined}
          add={ADDS[path] ? { label: ADDS[path], onClick: ignore } : undefined}
        />
        <PageSkeleton />
      </Stack>
    </Box>
  )
}
