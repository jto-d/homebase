/**
 * The auth gate for the MCP endpoint: a bearer token stands in for the browser session.
 *
 * MCP_TOKENS="<token>=<email>,<token>=<email>" — one token per person. Missing or
 * empty rejects everything. Never log a token or accept one in a URL.
 */
import { createHash, timingSafeEqual } from 'node:crypto'
import { prisma } from '@/lib/prisma'
import type { Viewer } from './session'

// Hashing gives timingSafeEqual the equal lengths it requires.
const sha256 = (value: string) => createHash('sha256').update(value).digest()

/** Who a token belongs to, read fresh from the database for the same reason `requireHousehold` does. */
export async function viewerForToken(token: string | undefined): Promise<Viewer | null> {
  if (!token) return null

  const given = sha256(token)
  let email: string | null = null
  for (const pair of (process.env.MCP_TOKENS ?? '').split(',')) {
    const [known, owner] = pair.split('=').map((part) => part.trim())
    if (known && owner && timingSafeEqual(sha256(known), given)) email = owner
  }
  if (!email) return null

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, householdId: true } })
  return user && { userId: user.id, householdId: user.householdId }
}
