import { requireHousehold } from '@/server/session'
import { SettingsView } from './SettingsView'

/** Everything it shows comes from the layout's household, so the gate is its only read. */
export default async function SettingsPage() {
  await requireHousehold()
  return <SettingsView />
}
