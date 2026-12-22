import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { UserFacingError } from '@/lib/errors'
import { createInvite, HOUSEHOLD_MAX_MEMBERS } from '@/lib/household'
import { memberLabel } from '@/lib/members'
import { requireHousehold, type Viewer } from './session'

/** The viewer and their household. Cached per request: the layout and some pages both read it. */
export const getHousehold = cache(async () => {
  const { userId, householdId } = await requireHousehold()
  const household = await prisma.household.findUniqueOrThrow({
    where: { id: householdId },
    select: {
      id: true,
      budgetStartYear: true,
      budgetStartMonth: true,
      // Creator first — the UI needs a stable order to pick out "me" vs "partner".
      members: { orderBy: { createdAt: 'asc' }, select: { id: true, name: true, email: true, color: true } },
    },
  })
  return { meId: userId, household }
})

export type HouseholdData = Awaited<ReturnType<typeof getHousehold>>

/**
 * Ids arrive from the client, so every one is re-checked against the caller's
 * household before it reaches a `where` clause. Without this a guessed id would
 * let someone file spend into another household's budget.
 */
export async function assertMember(householdId: string, userId: string): Promise<void> {
  const member = await prisma.user.count({ where: { id: userId, householdId } })
  if (member === 0) throw new UserFacingError('That person is not in your household')
}

/** Marks the month the budget begins. Household-wide — see the schema comment. */
export async function setBudgetStart(
  householdId: string,
  { year, month }: { year: number; month: number }
): Promise<void> {
  if (month < 1 || month > 12) throw new UserFacingError('That month does not exist')

  await prisma.household.update({
    where: { id: householdId },
    data: { budgetStartYear: year, budgetStartMonth: month },
  })
}

/** Mint an invite and the link to share. */
export async function createInviteLink({ userId, householdId }: Viewer): Promise<{ code: string; url: string }> {
  const { code } = await createInvite({ householdId, createdByUserId: userId })
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')
  return { code, url: `${appUrl}/join/${code}` }
}

/**
 * What the invite landing page shows, or null for an unknown code.
 *
 * The one read with no auth gate: it renders before the partner has signed in.
 * Exposes only the inviter's display name — never their email or anything about
 * the household's contents.
 */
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
