'use server'

import { z } from 'zod'
import { action } from '@/server/action'
import * as split from '@/server/split'
import { MAX_AMOUNT } from '../transactions/amount'

export const createSettlement = action(
  z.object({
    fromUserId: z.string(),
    toUserId: z.string(),
    amount: z.number().min(0.01).max(MAX_AMOUNT),
    date: z.string(),
    note: z.string().nullish(),
  }),
  ({ householdId }, input) => split.createSettlement(householdId, input)
)

export const deleteSettlement = action(z.object({ id: z.string() }), ({ householdId }, input) =>
  split.deleteSettlement(householdId, input)
)
