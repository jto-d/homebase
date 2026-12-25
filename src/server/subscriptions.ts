import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { roundCents } from '@/lib/budget'
import { addMonths, currentMonth, dayOf, isoDay, monthRange, parseDateOnly, utcToday } from '@/lib/date'
import { publicMessage, UserFacingError } from '@/lib/errors'
import { memberLabel } from '@/lib/members'
import {
  EVERYONE,
  firstWord,
  trackSubscriptions,
  yearlyShare,
  type Subscription,
  type SubscriptionData,
  type SubscriptionType,
  type TrackedSubscription,
} from '@/lib/subscriptions'
import { assertMember } from './household'
import { convertPercent, membersOf, personOrMe } from './inbox'
import { requireHousehold, type Viewer } from './session'

const CHARGE_MONTHS = 14

export type SubscriptionInput = Omit<Subscription, 'id' | 'payerId' | 'type'> & { type: SubscriptionType }

export async function subscriptionData(householdId: string): Promise<SubscriptionData> {
  const [members, rows] = await Promise.all([
    membersOf(householdId),
    prisma.subscription.findMany({ where: { householdId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] }),
  ])
  const starts = [...new Set(rows.flatMap((r) => r.names.map(firstWord)))].filter((word) => word != null)
  const charges =
    starts.length === 0
      ? []
      : await prisma.transaction.findMany({
          where: {
            householdId,
            date: { gte: monthRange(addMonths(currentMonth(), -CHARGE_MONTHS)).gte },
            OR: starts.map((word) => ({ merchant: { contains: word, mode: 'insensitive' as const } })),
          },
          orderBy: [{ date: 'asc' }, { id: 'asc' }],
          select: { id: true, merchant: true, date: true, amount: true, refund: true, originalAmount: true, ownerId: true },
        })

  return {
    subscriptions: rows.map(({ id, name, type, price, yearly, nextDate, billDay, partnerPercent, names, unseen, cancelledOn, ownerId }) => ({
      id,
      name,
      type,
      price: price?.toNumber() ?? null,
      yearly,
      nextDate: isoDay(nextDate),
      billDay,
      partnerPercent,
      names,
      unseen,
      cancelledOn: cancelledOn && isoDay(cancelledOn),
      ownerId,
      payerId: ownerId ?? members[0]!.id,
    })),
    charges: charges.map(({ id, merchant, date, amount, refund, originalAmount, ownerId }) => ({
      id,
      merchant,
      day: isoDay(date),
      amount: (originalAmount ?? amount.plus(refund)).toNumber(),
      ownerId,
    })),
  }
}

export async function getSubscriptions(): Promise<SubscriptionData> {
  const { householdId } = await requireHousehold()
  return subscriptionData(householdId)
}

const price = (typed: number | null) => (typed == null ? null : roundCents(typed))

async function toSave(householdId: string, input: SubscriptionInput) {
  const name = input.name.trim()
  if (!name) throw new UserFacingError('Give it a name')
  if (input.ownerId) await assertMember(householdId, input.ownerId)
  return {
    name,
    type: input.type,
    price: price(input.price),
    yearly: input.yearly,
    nextDate: parseDateOnly(input.nextDate),
    billDay: input.billDay,
    partnerPercent: input.partnerPercent,
    names: [...new Set(input.names.map((n) => n.trim()).filter(Boolean))],
    unseen: input.unseen,
    cancelledOn: input.cancelledOn == null ? null : parseDateOnly(input.cancelledOn),
    ownerId: input.ownerId,
  } satisfies Prisma.SubscriptionUncheckedUpdateInput
}

export async function addSubscription(householdId: string, input: SubscriptionInput): Promise<{ id: string }> {
  return prisma.subscription.create({ data: { householdId, ...(await toSave(householdId, input)) }, select: { id: true } })
}

async function update(householdId: string, id: string, data: Prisma.SubscriptionUncheckedUpdateManyInput) {
  const { count } = await prisma.subscription.updateMany({ where: { id, householdId }, data })
  if (count === 0) throw new UserFacingError('Subscription not found')
}

export async function editSubscription(householdId: string, { id, ...input }: SubscriptionInput & { id: string }): Promise<void> {
  await update(householdId, id, await toSave(householdId, input))
}

export async function cancelSubscription(householdId: string, { id, on }: { id: string; on: string | null }): Promise<void> {
  await update(householdId, id, { cancelledOn: on == null ? null : parseDateOnly(on) })
}

export async function moveSubscription(
  householdId: string,
  { id, nextDate, price: typed, unseen }: { id: string; nextDate: string; price: number | null; unseen: boolean }
): Promise<void> {
  await update(householdId, id, { nextDate: parseDateOnly(nextDate), price: price(typed), unseen, cancelledOn: null })
}

export async function deleteSubscription(householdId: string, id: string): Promise<void> {
  const { count } = await prisma.subscription.deleteMany({ where: { id, householdId } })
  if (count === 0) throw new UserFacingError('Subscription not found')
}

const JOINT = 'joint'

export async function listSubscriptions({ householdId, userId }: Viewer) {
  const [data, members] = await Promise.all([subscriptionData(householdId), membersOf(householdId)])
  return trackSubscriptions(data, isoDay(utcToday())).map((s) => {
    const payer = members.find((m) => m.id === s.ownerId)
    return {
      id: s.id,
      name: s.name,
      type: s.type,
      price: s.price,
      every: s.yearly ? 'year' : 'month',
      yearlyCost: s.price == null ? null : yearlyShare(s, EVERYONE),
      nextDate: s.next,
      payer: payer ? memberLabel(payer) : JOINT,
      partnerPercent: convertPercent(s.partnerPercent, s.ownerId, members, userId),
      statementNames: s.names,
      lastCharge: s.last && { date: s.last.day, amount: s.last.amount },
      chargeMissing: s.missing,
      cancelledOn: s.cancelledOn,
    }
  })
}

export interface AgentSubscription {
  id?: string
  name?: string
  type?: SubscriptionType
  price?: number | null
  every?: 'month' | 'year'
  nextDate?: string
  person?: string
  partnerPercent?: number
  statementNames?: string[]
  cancelled?: boolean
}

export async function saveSubscriptions(viewer: Viewer, items: readonly AgentSubscription[]) {
  const { householdId, userId } = viewer
  const members = await membersOf(householdId)
  const today = isoDay(utcToday())

  async function save(item: AgentSubscription) {
    const saved = trackSubscriptions(await subscriptionData(householdId), today)
    const old = item.id == null ? null : saved.find((s) => s.id === item.id)
    if (old === undefined) throw new UserFacingError('Subscription not found')

    const name = item.name?.trim() || old?.name
    const type = item.type ?? (old?.type as SubscriptionType | undefined)
    const nextDate = item.nextDate ?? old?.next
    const yearly = item.every == null ? old?.yearly : item.every === 'year'
    if (!name || !type || !nextDate || yearly == null) {
      throw new UserFacingError('A new subscription needs name, type, every and nextDate')
    }
    const ownerId =
      item.person == null
        ? old
          ? old.ownerId
          : userId
        : item.person.trim().toLowerCase() === JOINT
          ? null
          : (await personOrMe(viewer, item.person)).id
    const twin = (s: TrackedSubscription) => !s.cancelledOn && s.ownerId === ownerId && s.name.toLowerCase() === name.toLowerCase()
    const existing = old ? undefined : saved.find(twin)
    if (existing) throw new UserFacingError(`${name} is already saved. To change it, pass id ${existing.id}.`)
    if (members.length < 2 && item.partnerPercent) throw new UserFacingError('There is nobody to split with yet')

    const names = item.statementNames ?? old?.names ?? []
    const input: SubscriptionInput = {
      name,
      type,
      price: item.price === undefined ? (old?.price ?? null) : item.price,
      yearly,
      nextDate,
      billDay: old && nextDate === old.next ? old.billDay : dayOf(nextDate),
      partnerPercent:
        item.partnerPercent == null ? (old?.partnerPercent ?? 0) : convertPercent(item.partnerPercent, ownerId, members, userId),
      names,
      unseen: item.statementNames == null && (old?.unseen ?? false),
      cancelledOn: item.cancelled == null ? (old?.cancelledOn ?? null) : item.cancelled ? (old?.cancelledOn ?? today) : null,
      ownerId,
    }
    if (old) await editSubscription(householdId, { id: old.id, ...input })
    const id = old ? old.id : (await addSubscription(householdId, input)).id
    return { id, name, price: input.price, every: yearly ? 'year' : 'month', nextDate, cancelledOn: input.cancelledOn }
  }

  const results = []
  for (const item of items) {
    try {
      results.push({ ok: true, ...(await save(item)) })
    } catch (error) {
      results.push({ ok: false, id: item.id, name: item.name, error: publicMessage(error) })
    }
  }
  return results
}
