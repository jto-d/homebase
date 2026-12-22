/**
 * The auth gate for server components, server actions and route handlers.
 *
 * Every read goes through a `get*` function that calls this first, rather
 * than relying on the layout's redirect: layouts don't re-run on client
 * navigation and don't guard server actions.
 */
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { getToken } from 'next-auth/jwt'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

/** Who is asking. `userId` is only for attribution — scope queries by `householdId`. */
export interface Viewer {
  userId: string
  householdId: string
}

/**
 * householdId is read from the DB, not the session — accepting an invite moves
 * the user and deletes their old household, so a sign-in-time value goes stale.
 */
async function findViewer(userId: string | undefined): Promise<Viewer | null> {
  if (!userId) return null
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, householdId: true } })
  return user && { userId: user.id, householdId: user.householdId }
}

/** Cached per request, so several loaders on one page cost one lookup. */
export const requireHousehold = cache(async (): Promise<Viewer> => {
  const viewer = await findViewer((await auth())?.userId)
  if (!viewer) redirect('/login')
  return viewer
})

/**
 * The gate for route handlers; null means signed out. Reads the cookie off the
 * request because `auth()` calls `headers()`, which throws in a route handler
 * under `next dev`.
 */
export async function viewerFrom(request: Request): Promise<Viewer | null> {
  // Behind the proxy the request URL is plain http, so say outright which cookie
  // Auth.js set: in production it is the __Secure- one.
  const secureCookie = process.env.NODE_ENV === 'production'
  const token = await getToken({ req: request, secret: process.env.AUTH_SECRET, secureCookie })
  return findViewer(token?.userId)
}
