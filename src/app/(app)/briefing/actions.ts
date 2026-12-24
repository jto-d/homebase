'use server'

import { z } from 'zod'
import { action } from '@/server/action'
import * as briefing from '@/server/briefing'
import * as notes from '@/server/notes'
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
  transactions.setTransactionAmount(householdId, input)
)

export const setNote = action(
  z.object({ ids: z.array(id).min(1), note: z.string().max(500) }),
  async ({ householdId }, { ids, note }) => {
    await Promise.all(ids.map((id) => transactions.setTransactionNote(householdId, { id, note })))
  }
)

export const attachNote = action(z.object({ id, chargeId: id }), ({ householdId }, input) =>
  notes.attachNote(householdId, input)
)

export const ruleOutCandidates = action(z.object({ id }), ({ householdId }, input) =>
  notes.ruleOutCandidates(householdId, input)
)

export const deleteNote = action(z.object({ id }), ({ householdId }, input) => notes.deleteNote(householdId, input))

export const restoreNote = action(
  z.object({ text: z.string().max(500), date: z.string(), ownerId: id }),
  ({ householdId }, input) => notes.saveNote(householdId, input)
)

export const remove = action(z.object({ id }), ({ householdId }, input) =>
  transactions.deleteTransaction(householdId, input)
)
