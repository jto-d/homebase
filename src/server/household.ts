import type { Prisma } from '@prisma/client'
import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { UserFacingError } from '@/lib/errors'
import { createInvite, HOUSEHOLD_MAX_MEMBERS } from '@/lib/household'
import { memberLabel } from '@/lib/members'
import { requireHousehold, type Viewer } from './session'

export const getHousehold = cache(async () => {
  const { userId, householdId } = await requireHousehold()
  const household = await prisma.household.findUniqueOrThrow({
    where: { id: householdId },
    select: {
      id: true,
      budgetStartYear: true,
      budgetStartMonth: true,
      members: { orderBy: { createdAt: 'asc' }, select: { id: true, name: true, email: true, color: true } },
    },
  })
  return { meId: userId, household }
})

export type HouseholdData = Awaited<ReturnType<typeof getHousehold>>

export async function assertMember(householdId: string, userId: string, tx: Prisma.TransactionClient = prisma): Promise<void> {
  const member = await tx.user.count({ where: { id: userId, householdId } })
  if (member === 0) throw new UserFacingError('That person is not in your household')
}

export async function lockHousehold(tx: Prisma.TransactionClient, householdId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "Household" WHERE id = ${householdId} FOR NO KEY UPDATE`
}

export async function setBudgetStart(
  householdId: string,
  { year, month }: { year: number; month: number }
): Promise<void> {
  await prisma.household.update({
    where: { id: householdId },
    data: { budgetStartYear: year, budgetStartMonth: month },
  })
}

export async function createInviteLink({ userId, householdId }: Viewer): Promise<{ url: string }> {
  const code = await createInvite({ householdId, createdByUserId: userId })
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')
  return { url: `${appUrl}/join/${code}` }
}

export async function invitePreview(code: string): Promise<{ inviterName: string; householdFull: boolean } | null> {
  const invite = await prisma.householdInvite.findUnique({
    where: { code },
    select: {
      createdBy: { select: { name: true, email: true } },
      household: { select: { _count: { select: { members: true } } } },
    },
  })
  return (
    invite && {
      inviterName: memberLabel(invite.createdBy),
      householdFull: invite.household._count.members >= HOUSEHOLD_MAX_MEMBERS,
    }
  )
}

export const membersOf = (householdId: string) =>
  prisma.user.findMany({
    where: { householdId },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, name: true, email: true },
  })
