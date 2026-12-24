import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { isoDay, parseDateOnly } from '@/lib/date'
import { UserFacingError } from '@/lib/errors'
import { filedWhere } from './budget'
import { assertMember } from './household'
import { lockCharges } from './transactions'

async function openCharges(householdId: string, ids: string[]): Promise<Prisma.TransactionWhereInput> {
  return { householdId, id: { in: ids }, note: null, NOT: await filedWhere(householdId) }
}

export async function waitingNotes(householdId: string) {
  const notes = await prisma.purchaseNote.findMany({
    where: { householdId },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
  })
  const candidates = await prisma.transaction.findMany({
    where: await openCharges(householdId, notes.flatMap((n) => n.candidateIds)),
    select: { id: true },
  })
  const open = new Set(candidates.map((c) => c.id))
  return notes.map(({ id, text, date, ownerId, candidateIds, ruledOutIds }) => ({
    id,
    text,
    date: isoDay(date),
    ownerId,
    candidateIds: candidateIds.filter((c) => open.has(c)),
    ruledOutIds,
  }))
}

export type WaitingNote = Awaited<ReturnType<typeof waitingNotes>>[number]

export async function saveNote(
  householdId: string,
  { text, date, ownerId }: { text: string; date: string; ownerId: string }
): Promise<{ id: string }> {
  const trimmed = text.trim()
  if (!trimmed) throw new UserFacingError('Write a note first')
  await assertMember(householdId, ownerId)
  return prisma.purchaseNote.create({
    data: { householdId, ownerId, text: trimmed, date: parseDateOnly(date) },
    select: { id: true },
  })
}

async function findNote(householdId: string, id: string) {
  const note = await prisma.purchaseNote.findFirst({ where: { id, householdId } })
  if (!note) throw new UserFacingError('That note is already matched or deleted')
  return note
}

export async function attachNote(householdId: string, { id, chargeId }: { id: string; chargeId: string }) {
  const { text } = await findNote(householdId, id)
  const open = await openCharges(householdId, [chargeId])
  await prisma.$transaction(async (tx) => {
    await lockCharges(tx, householdId, [chargeId])
    const { count } = await tx.purchaseNote.deleteMany({ where: { id, householdId } })
    if (count === 0) throw new UserFacingError('That note is already matched or deleted')
    const charge = await tx.transaction.updateMany({ where: open, data: { note: text } })
    if (charge.count === 0) throw new UserFacingError('That charge is already approved, has a note, or is gone')
    await tx.agentProposal.deleteMany({ where: { transactionId: chargeId } })
  })
}

export async function matchNote(householdId: string, { id, chargeIds }: { id: string; chargeIds: string[] }) {
  const candidateIds = [...new Set(chargeIds)]
  const { ruledOutIds } = await findNote(householdId, id)
  if (candidateIds.some((c) => ruledOutIds.includes(c))) {
    throw new UserFacingError('A person already said this note is not for one of those charges')
  }
  if (candidateIds.length === 1) {
    await attachNote(householdId, { id, chargeId: candidateIds[0] })
    return { matched: true }
  }

  const open = await openCharges(householdId, candidateIds)
  await prisma.$transaction(async (tx) => {
    await lockCharges(tx, householdId, candidateIds)
    if ((await tx.transaction.count({ where: open })) < candidateIds.length) {
      throw new UserFacingError('One of those charges is already approved, has a note, or is gone')
    }
    const { count } = await tx.purchaseNote.updateMany({ where: { id, householdId }, data: { candidateIds } })
    if (count === 0) throw new UserFacingError('That note is already matched or deleted')
  })
  return { matched: false, asking: candidateIds.length }
}

export async function ruleOutCandidates(householdId: string, { id }: { id: string }): Promise<void> {
  const { candidateIds, ruledOutIds } = await findNote(householdId, id)
  await prisma.purchaseNote.updateMany({
    where: { id, householdId },
    data: { candidateIds: [], ruledOutIds: [...new Set([...ruledOutIds, ...candidateIds])] },
  })
}

export async function deleteNote(householdId: string, { id }: { id: string }): Promise<void> {
  await prisma.purchaseNote.deleteMany({ where: { id, householdId } })
}
