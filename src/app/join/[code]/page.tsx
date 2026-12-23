import { auth } from '@/auth'
import { invitePreview } from '@/server/household'
import { JoinCard } from './JoinCard'

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const [preview, session] = await Promise.all([invitePreview(code), auth()])
  return <JoinCard code={code} preview={preview} signedIn={!!session?.userId} />
}
