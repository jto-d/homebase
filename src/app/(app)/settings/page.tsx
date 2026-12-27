import type { Metadata } from 'next'
import { requireHousehold } from '@/server/session'
import { SettingsView } from './SettingsView'

export const metadata: Metadata = { title: 'Settings' }

export default async function SettingsPage() {
  await requireHousehold()
  return <SettingsView />
}
