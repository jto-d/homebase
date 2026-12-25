import { createHash, timingSafeEqual } from 'node:crypto'
import { prisma } from '@/lib/prisma'
import type { Viewer } from './session'

export type Scope = 'full' | 'perks'

const ENTRY = /^\s*([^=\s]+)\s*=\s*([^=:\s]+)(:perks)?\s*$/

const sha256 = (value: string) => createHash('sha256').update(value).digest()

export async function accessForToken(
  token: string | undefined
): Promise<{ viewer: Viewer; scope: Scope } | null> {
  if (!token) return null

  const given = sha256(token)
  let owner: { email: string; scope: Scope } | null = null
  for (const entry of (process.env.MCP_TOKENS ?? '').split(',')) {
    const [, known, email, perks] = ENTRY.exec(entry) ?? []
    if (known && email && timingSafeEqual(sha256(known), given)) owner = { email, scope: perks ? 'perks' : 'full' }
  }
  if (!owner) return null

  const user = await prisma.user.findUnique({ where: { email: owner.email }, select: { id: true, householdId: true } })
  return user && { viewer: { userId: user.id, householdId: user.householdId }, scope: owner.scope }
}
