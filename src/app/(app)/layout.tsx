import { getHousehold } from '@/server/household'
import { AppShell } from './AppShell'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell data={await getHousehold()}>{children}</AppShell>
}
