'use server'

import { z } from 'zod'
import { MAX_BALANCE } from '@/lib/accountTypes'
import { setManualBalance } from '@/server/accounts'
import { action, monthFields } from '@/server/action'
import * as briefing from '@/server/briefing'
import { setNodeContributed } from '@/server/budget'
import * as notes from '@/server/notes'
import * as refunds from '@/server/refunds'
import * as transactions from '@/server/transactions'

const id = z.string()
const filing = { amount: z.number(), category: z.string(), partnerAmount: z.number() }

export const approve = action(
  z.object({
    items: z.array(z.object({ id, ...filing, note: z.string().nullable() })).min(1),
  }),
  briefing.approveCharges
)

export const undo = action(
  z.object({
    items: z.array(z.object({ id, category: z.string().nullable(), approved: z.object(filing) })).min(1),
  }),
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

export const applyRefund = action(z.object({ id, chargeId: id }), ({ householdId }, input) =>
  refunds.applyRefund(householdId, input)
)

export const ignoreRefund = action(z.object({ id, ignored: z.boolean() }), ({ householdId }, input) =>
  refunds.ignoreRefund(householdId, input)
)

export const keepWaiting = action(z.object({ id }), ({ householdId }, input) => refunds.keepWaiting(householdId, input))

export const setContributed = action(
  z.object({ ...monthFields, items: z.array(z.object({ id, amount: z.number() })).min(1) }),
  ({ householdId }, input) => setNodeContributed(householdId, input)
)

export const setBalance = action(z.object({ id, amount: z.number().min(0).max(MAX_BALANCE) }), ({ householdId }, input) =>
  setManualBalance(householdId, input)
)
