import { auth } from '@/auth'
import { invitePreview } from '@/server/household'
import { JoinCard } from './JoinCard'

/**
 * Public invite landing page — outside the (app) route group so it renders for a
 * partner who hasn't signed in.
 */
export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const [preview, session] = await Promise.all([invitePreview(code), auth()])
  return <JoinCard code={code} preview={preview} signedIn={!!session?.userId} />
}
