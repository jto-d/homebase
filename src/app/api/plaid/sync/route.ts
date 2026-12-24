import { publicMessage } from '@/lib/errors'
import { syncBanks } from '@/server/plaid'
import { viewerFrom } from '@/server/session'

export async function POST(request: Request) {
  const viewer = await viewerFrom(request)
  if (!viewer) return Response.json({ error: 'Sign in again to sync' }, { status: 401 })
  try {
    await syncBanks(viewer.householdId)
    return Response.json({ data: null })
  } catch (error) {
    return Response.json({ error: publicMessage(error) })
  }
}
