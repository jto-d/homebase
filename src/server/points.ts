import type { Prisma } from '@prisma/client'
import { findProduct, type RewardsProgram } from '@/lib/cardCatalog'
import { assertPastDay, isoDay, parseDateOnly, possibleToday } from '@/lib/date'
import { POINT_NAMES } from '@/lib/earning'
import { UserFacingError } from '@/lib/errors'
import { MAX_POINTS, PROGRAM_KEYS, programKey, totalPoints, type Points, type PointsProgram, type Redemption } from '@/lib/points'
import { prisma } from '@/lib/prisma'
import { assertMember, lockHousehold, membersOf } from './household'
import { requireHousehold } from './session'

export interface DeletedRedemption extends Redemption {
  cashPrice: string | null
  ownerId: string | null
  createdAt: string
}

const newProgramId = (ownerId: string, key: RewardsProgram) => `${ownerId}:${key}`

const findPrograms = (tx: Prisma.TransactionClient, where: Prisma.PointsProgramWhereInput) =>
  tx.pointsProgram.findMany({ where, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] })

export async function readPoints(householdId: string): Promise<Points> {
  const [rows, redemptions, cards, members] = await Promise.all([
    findPrograms(prisma, { householdId }),
    prisma.pointsRedemption.findMany({
      where: { program: { householdId } },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      select: { id: true, programId: true, points: true, date: true, description: true },
    }),
    prisma.creditCard.findMany({
      where: { householdId, plaidAccount: { type: 'credit', balance: { not: null } } },
      select: { ownerId: true, design: true },
    }),
    membersOf(householdId),
  ])

  const saved = rows.map((row) => ({
    ownerId: row.ownerId,
    key: programKey(row),
    program: {
      id: row.id,
      name: row.name,
      ownerId: row.ownerId,
      savedBalance: row.catalogKey && !row.balanceAt ? null : row.balance,
      typedOn: row.balanceAt && isoDay(row.balanceAt),
    } satisfies PointsProgram,
  }))

  return {
    programs: members.flatMap(({ id: ownerId }) => {
      const own = saved.filter((s) => s.ownerId === ownerId)
      const earned = cards.filter((c) => c.ownerId === ownerId).map((c) => findProduct(c.design)?.rewardsProgram)
      return [
        ...PROGRAM_KEYS.flatMap((key): PointsProgram[] => {
          const known = own.filter((s) => s.key === key).map((s) => s.program)
          if (known.length > 0 || !earned.includes(key)) return known
          return [{ id: newProgramId(ownerId, key), name: POINT_NAMES[key], ownerId, savedBalance: null, typedOn: null }]
        }),
        ...own.filter((s) => !s.key).map((s) => s.program),
      ]
    }),
    redemptions: redemptions.map(({ date, description, ...r }) => ({ ...r, what: description, day: isoDay(date) })),
  }
}

export async function getPoints(): Promise<Points> {
  const { householdId } = await requireHousehold()
  return readPoints(householdId)
}

function changePoints<T>(householdId: string, change: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await lockHousehold(tx, householdId)
    return change(tx)
  })
}

async function savedProgramId(tx: Prisma.TransactionClient, householdId: string, id: string): Promise<string> {
  const saved = await tx.pointsProgram.findFirst({ where: { id, householdId }, select: { id: true } })
  if (saved) return saved.id

  const members = await tx.user.findMany({ where: { householdId }, select: { id: true } })
  const wanted = members
    .flatMap(({ id: ownerId }) => PROGRAM_KEYS.map((key) => ({ ownerId, key })))
    .find(({ ownerId, key }) => newProgramId(ownerId, key) === id)
  if (!wanted) throw new UserFacingError('Points program not found')

  const { ownerId, key } = wanted
  const known = (await findPrograms(tx, { householdId, ownerId })).find((row) => programKey(row) === key)
  if (known) return known.id
  await tx.pointsProgram.create({
    data: {
      id,
      householdId,
      ownerId,
      catalogKey: key,
      name: POINT_NAMES[key],
      kind: key === 'chase-ultimate-rewards' ? 'TRANSFERABLE' : 'AIRLINE',
      balance: 0,
    },
  })
  return id
}

function assertPoints(points: number, least: number): void {
  if (Number.isInteger(points) && points >= least && points <= MAX_POINTS) return
  throw new UserFacingError(`Points must be a whole number from ${least} to ${MAX_POINTS}`)
}

export async function setPointsBalance(
  householdId: string,
  { programId, balance, day }: { programId: string; balance: number; day: string }
): Promise<void> {
  assertPoints(balance, 0)
  if (!possibleToday().includes(day)) throw new UserFacingError(`${day} is not today’s date`)
  const balanceAt = parseDateOnly(day)
  await changePoints(householdId, async (tx) => {
    const id = await savedProgramId(tx, householdId, programId)
    const alreadyOut = await tx.pointsRedemption.findMany({
      where: { programId: id, date: { gte: balanceAt } },
      select: { points: true },
    })
    await tx.pointsProgram.update({ where: { id }, data: { balance: balance + totalPoints(alreadyOut), balanceAt } })
  })
}

export async function restorePointsBalance(
  householdId: string,
  { programId, savedBalance, typedOn }: { programId: string } & Pick<PointsProgram, 'savedBalance' | 'typedOn'>
): Promise<void> {
  const data = { balance: savedBalance ?? 0, balanceAt: typedOn && parseDateOnly(typedOn) }
  await changePoints(householdId, async (tx) => {
    await tx.pointsProgram.update({ where: { id: await savedProgramId(tx, householdId, programId) }, data })
  })
}

async function assertNotLogged(
  tx: Prisma.TransactionClient,
  { programId, points, date }: { programId: string; points: number; date: Date }
): Promise<void> {
  const same = await tx.pointsRedemption.findFirst({ where: { programId, points, date }, select: { id: true, description: true } })
  if (!same) return
  throw new UserFacingError(
    `The same redemption is already logged for ${isoDay(date)}: "${same.description}" (redemptionId ${same.id}). If this is a different one, set another to true`
  )
}

export async function saveRedemption(
  householdId: string,
  { id, programId, what, points, day, refuseRepeat = false }: Omit<Redemption, 'id'> & { id?: string; refuseRepeat?: boolean }
): Promise<{ id: string }> {
  const description = what.trim()
  if (!description) throw new UserFacingError('Say what the points were for')
  assertPoints(points, 1)
  assertPastDay(day)
  return changePoints(householdId, async (tx) => {
    const data = { programId: await savedProgramId(tx, householdId, programId), description, points, date: parseDateOnly(day) }
    if (refuseRepeat) await assertNotLogged(tx, data)
    if (!id) return tx.pointsRedemption.create({ data, select: { id: true } })
    const { count } = await tx.pointsRedemption.updateMany({ where: { id, program: { householdId } }, data })
    if (count === 0) throw new UserFacingError('That redemption was deleted')
    return { id }
  })
}

export async function deleteRedemption(householdId: string, { id }: { id: string }): Promise<DeletedRedemption> {
  return changePoints(householdId, async (tx) => {
    const row = await tx.pointsRedemption.findFirst({ where: { id, program: { householdId } } })
    if (!row) throw new UserFacingError('No redemption has that id. It may already be deleted')
    await tx.pointsRedemption.delete({ where: { id } })
    const { date, description, cashPrice, createdAt, ...rest } = row
    return {
      ...rest,
      what: description,
      day: isoDay(date),
      cashPrice: cashPrice && cashPrice.toString(),
      createdAt: createdAt.toISOString(),
    }
  })
}

export async function restoreRedemption(
  householdId: string,
  { what, day, programId, ownerId, ...rest }: DeletedRedemption
): Promise<void> {
  await changePoints(householdId, async (tx) => {
    if (ownerId) await assertMember(householdId, ownerId, tx)
    await tx.pointsRedemption.createMany({
      data: {
        ...rest,
        programId: await savedProgramId(tx, householdId, programId),
        ownerId,
        description: what,
        date: parseDateOnly(day),
      },
      skipDuplicates: true,
    })
  })
}
