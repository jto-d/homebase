import { cache } from 'react'
import { redirect } from 'next/navigation'
import { getToken } from 'next-auth/jwt'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

export interface Viewer {
  userId: string
  householdId: string
}

async function findViewer(userId: string | undefined): Promise<Viewer | null> {
  if (!userId) return null
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, householdId: true } })
  return user && { userId: user.id, householdId: user.householdId }
}

export const requireHousehold = cache(async (): Promise<Viewer> => {
  const viewer = await findViewer((await auth())?.userId)
  if (!viewer) redirect('/login')
  return viewer
})

export async function viewerFrom(request: Request): Promise<Viewer | null> {
  const secureCookie = process.env.NODE_ENV === 'production'
  const token = await getToken({ req: request, secret: process.env.AUTH_SECRET, secureCookie })
  return findViewer(token?.userId)
}
