import { publicMessage } from '@/lib/errors'
import { syncPlaidTransactions } from '@/server/plaid'
import { viewerFrom } from '@/server/session'

export async function POST(request: Request) {
  const viewer = await viewerFrom(request)
  if (!viewer) return Response.json({ error: 'Sign in again to sync' }, { status: 401 })
  try {
    return Response.json({ data: await syncPlaidTransactions(viewer.householdId) })
  } catch (error) {
    return Response.json({ error: publicMessage(error) })
  }
}
