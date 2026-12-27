import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { getWaitingCount } from '@/server/briefing'
import { getHousehold } from '@/server/household'
import { getBanks } from '@/server/plaid'
import { AppShell } from './AppShell'
import { ShellSkeleton } from './ShellSkeleton'

async function LoadedShell({ children }: { children: React.ReactNode }) {
  const [data, waiting, banks] = await Promise.all([getHousehold(), getWaitingCount(), getBanks()])
  return (
    <AppShell data={data} waiting={waiting} banks={banks}>
      {children}
    </AppShell>
  )
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await auth())?.userId) redirect('/login')
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <LoadedShell>{children}</LoadedShell>
    </Suspense>
  )
}
