'use server'

import { z } from 'zod'
import { action } from '@/server/action'
import * as briefing from '@/server/briefing'
import * as transactions from '@/server/transactions'

const id = z.string()

export const approve = action(
  z.object({
    items: z.array(z.object({ id, amount: z.number(), category: z.string(), partnerAmount: z.number() })).min(1),
  }),
  briefing.approveCharges
)

export const undo = action(
  z.object({ items: z.array(z.object({ id, category: z.string().nullable() })).min(1) }),
  briefing.undoApproval
)

export const setAmount = action(z.object({ id, amount: z.number() }), ({ householdId }, input) =>
  transactions.updateTransaction(householdId, input)
)

export const setNote = action(
  z.object({ ids: z.array(id).min(1), note: z.string().max(500) }),
  async ({ householdId }, { ids, note }) => {
    await Promise.all(ids.map((id) => transactions.updateTransaction(householdId, { id, note })))
  }
)

export const remove = action(z.object({ id }), ({ householdId }, input) =>
  transactions.deleteTransaction(householdId, input)
)
