'use server'

import { z } from 'zod'
import { MAX_PRICE, SUBSCRIPTION_TYPES } from '@/lib/subscriptions'
import { action } from '@/server/action'
import * as subscriptions from '@/server/subscriptions'

const id = z.string()
const price = z.number().positive().max(MAX_PRICE).nullable()

const fields = {
  name: z.string().max(100),
  type: z.enum(SUBSCRIPTION_TYPES),
  price,
  yearly: z.boolean(),
  nextDate: z.iso.date(),
  billDay: z.int().min(1).max(31),
  ownerId: id.nullable(),
  partnerPercent: z.int().min(0).max(100),
  names: z.array(z.string().max(100)).max(20),
  unseen: z.boolean(),
  cancelledOn: z.iso.date().nullable(),
  since: z.iso.date(),
  inBudget: z.boolean(),
}

export const add = action(z.object(fields), ({ householdId }, input) => subscriptions.addSubscription(householdId, input))

export const edit = action(z.object({ id, ...fields }), ({ householdId }, input) =>
  subscriptions.editSubscription(householdId, input)
)

export const cancel = action(z.object({ id, on: z.iso.date().nullable() }), ({ householdId }, input) =>
  subscriptions.cancelSubscription(householdId, input)
)

export const move = action(z.object({ id, nextDate: z.iso.date(), price, unseen: z.boolean() }), ({ householdId }, input) =>
  subscriptions.moveSubscription(householdId, input)
)

export const remove = action(z.object({ id }), ({ householdId }, input) =>
  subscriptions.deleteSubscription(householdId, input.id)
)
