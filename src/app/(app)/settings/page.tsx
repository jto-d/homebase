import { requireHousehold } from '@/server/session'
import { SettingsView } from './SettingsView'

export default async function SettingsPage() {
  await requireHousehold()
  return <SettingsView />
}
