import type { Metadata } from 'next'
import { getDigest } from '@/server/briefing'
import { BriefingView } from './BriefingView'

export const metadata: Metadata = { title: 'Briefing' }

export default async function BriefingPage() {
  return <BriefingView data={await getDigest()} />
}
