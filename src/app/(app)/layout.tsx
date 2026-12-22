import { getHousehold } from '@/server/household'
import { AppShell } from './AppShell'

/**
 * No middleware.ts — everything needing a session lives inside this route group,
 * everything public (/login, /join/[code]) outside it. `getHousehold` redirects
 * to /login, and so does every page's own read: layouts don't re-run on navigation.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell data={await getHousehold()}>{children}</AppShell>
}
