import { getWaitingCount } from '@/server/briefing'
import { getHousehold } from '@/server/household'
import { AppShell } from './AppShell'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [data, waiting] = await Promise.all([getHousehold(), getWaitingCount()])
  return (
    <AppShell data={data} waiting={waiting}>
      {children}
    </AppShell>
  )
}
