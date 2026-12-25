import { randomBytes } from 'node:crypto'
import type { Prisma, User } from '@prisma/client'
import { prisma } from './prisma'
import { matchBudgetLines } from './budget'
import { UserFacingError } from './errors'
import { nextMemberColor, MEMBER_COLORS } from './members'

export const HOUSEHOLD_MAX_MEMBERS = 2

export async function migrateHouseholdRecords(
  tx: Prisma.TransactionClient,
  fromHouseholdId: string,
  toHouseholdId: string
): Promise<void> {
  const move = { where: { householdId: fromHouseholdId }, data: { householdId: toHouseholdId } }
  await tx.budgetNode.updateMany(move)
  await tx.incomeSource.updateMany(move)
  await tx.transaction.updateMany(move)
  await tx.plaidItem.updateMany(move)
  await tx.manualAccount.updateMany(move)
  await tx.accountBalance.updateMany(move)
  await tx.subscription.updateMany(move)
  await tx.settlement.updateMany(move)
  await tx.purchaseNote.updateMany(move)
  await tx.refund.updateMany(move)
  await tx.creditCard.updateMany(move)
  await tx.pointsProgram.updateMany(move)
}

async function claimInvite(
  tx: Prisma.TransactionClient,
  code: string,
  acceptedByUserId: string,
  householdId: string
): Promise<boolean> {
  const claimed = await tx.householdInvite.updateMany({
    where: { code, status: 'PENDING' },
    data: { status: 'ACCEPTED', acceptedByUserId, acceptedAt: new Date() },
  })
  if (claimed.count === 0) return false

  await tx.householdInvite.deleteMany({ where: { householdId, status: 'PENDING' } })
  return true
}

async function createSoloUser(email: string, name: string | null): Promise<User> {
  return prisma.$transaction(async (tx) => {
    const household = await tx.household.create({ data: {} })
    return tx.user.create({
      data: { email, name, color: MEMBER_COLORS[0], householdId: household.id },
    })
  })
}

async function createUserIntoInvite(
  email: string,
  name: string | null,
  inviteCode: string
): Promise<User | null> {
  try {
    return await prisma.$transaction(async (tx) => {
      const invite = await tx.householdInvite.findUnique({
        where: { code: inviteCode },
        select: {
          status: true,
          householdId: true,
          household: { select: { members: { select: { color: true } } } },
        },
      })

      if (!invite || invite.status !== 'PENDING') return null
      const members = invite.household.members
      if (members.length >= HOUSEHOLD_MAX_MEMBERS) return null

      const user = await tx.user.create({
        data: {
          email,
          name,
          color: nextMemberColor(members.map((m) => m.color)),
          householdId: invite.householdId,
        },
      })

      if (!(await claimInvite(tx, inviteCode, user.id, invite.householdId))) {
        throw new InviteRaceLost()
      }

      return user
    })
  } catch (err) {
    if (err instanceof InviteRaceLost) return null
    throw err
  }
}

class InviteRaceLost extends Error {}

export async function createInvite(input: {
  householdId: string
  createdByUserId: string
}): Promise<string> {
  const memberCount = await prisma.user.count({ where: { householdId: input.householdId } })
  if (memberCount >= HOUSEHOLD_MAX_MEMBERS) {
    throw new UserFacingError('Your household is already full')
  }

  const code = randomBytes(9).toString('base64url')
  await prisma.householdInvite.create({
    data: { code, householdId: input.householdId, createdByUserId: input.createdByUserId },
  })
  return code
}

export async function upsertUserForSignIn(input: {
  email: string
  name?: string | null
  inviteCode?: string | null
}): Promise<User> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } })
  if (existing) return existing

  const name = input.name?.trim() || null
  if (input.inviteCode) {
    const joined = await createUserIntoInvite(input.email, name, input.inviteCode)
    if (joined) return joined
  }
  return createSoloUser(input.email, name)
}

export async function acceptInvite(input: { code: string; userId: string }): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({
      where: { id: input.userId },
      select: {
        id: true,
        householdId: true,
        household: { select: { _count: { select: { members: true } } } },
      },
    })

    const target = await tx.householdInvite.findUnique({
      where: { code: input.code },
      select: {
        status: true,
        householdId: true,
        household: { select: { members: { select: { color: true } } } },
      },
    })

    if (!target) throw new UserFacingError('Invite not found')
    if (target.householdId === user.householdId) {
      throw new UserFacingError('You’re already a member of this household')
    }
    if (target.status !== 'PENDING') throw new UserFacingError('This invite has already been used')
    if (user.household._count.members >= HOUSEHOLD_MAX_MEMBERS) {
      throw new UserFacingError('You’re already paired with someone')
    }
    if (target.household.members.length >= HOUSEHOLD_MAX_MEMBERS) {
      throw new UserFacingError('That household is already full')
    }

    if (!(await claimInvite(tx, input.code, user.id, target.householdId))) {
      throw new UserFacingError('This invite has already been used')
    }

    const previousHouseholdId = user.householdId
    await migrateHouseholdRecords(tx, previousHouseholdId, target.householdId)
    await matchBudgetLines(tx, target.householdId)

    await tx.user.update({
      where: { id: user.id },
      data: {
        householdId: target.householdId,
        color: nextMemberColor(target.household.members.map((m) => m.color)),
      },
    })

    const remaining = await tx.user.count({ where: { householdId: previousHouseholdId } })
    if (remaining === 0) {
      await tx.household.delete({ where: { id: previousHouseholdId } })
    }
  })
}
