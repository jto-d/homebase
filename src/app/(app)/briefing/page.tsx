import { getDigest } from '@/server/briefing'
import { BriefingView } from './BriefingView'

export default async function BriefingPage() {
  return <BriefingView data={await getDigest()} />
}
