'use server'

import { z } from 'zod'
import { action } from '@/server/action'
import * as split from '@/server/split'

export const createSettlement = action(
  z.object({
    fromUserId: z.string(),
    toUserId: z.string(),
    amount: z.number(),
    date: z.string(),
    note: z.string().nullish(),
  }),
  ({ householdId }, input) => split.createSettlement(householdId, input)
)

export const deleteSettlement = action(z.object({ id: z.string() }), ({ householdId }, input) =>
  split.deleteSettlement(householdId, input)
)
