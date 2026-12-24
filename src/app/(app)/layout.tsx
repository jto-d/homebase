import { getWaitingCount } from '@/server/briefing'
import { getHousehold } from '@/server/household'
import { getBanks } from '@/server/plaid'
import { AppShell } from './AppShell'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [data, waiting, banks] = await Promise.all([getHousehold(), getWaitingCount(), getBanks()])
  return (
    <AppShell data={data} waiting={waiting} banks={banks}>
      {children}
    </AppShell>
  )
}
