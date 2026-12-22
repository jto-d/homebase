import { publicMessage } from '@/lib/errors'
import { syncPlaidTransactions } from '@/server/plaid'
import { viewerFrom } from '@/server/session'

/**
 * A route rather than a server action: a sync can take a while, and Next runs a
 * client's actions one at a time, so every edit would wait for it. The caller
 * refreshes the page afterwards.
 */
export async function POST(request: Request) {
  const viewer = await viewerFrom(request)
  if (!viewer) return Response.json({ error: 'Sign in again to sync' }, { status: 401 })
  try {
    return Response.json({ data: await syncPlaidTransactions(viewer.householdId) })
  } catch (error) {
    return Response.json({ error: publicMessage(error) })
  }
}
