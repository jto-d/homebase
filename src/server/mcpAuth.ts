import { createHash, timingSafeEqual } from 'node:crypto'
import { prisma } from '@/lib/prisma'
import type { Viewer } from './session'

const sha256 = (value: string) => createHash('sha256').update(value).digest()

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
