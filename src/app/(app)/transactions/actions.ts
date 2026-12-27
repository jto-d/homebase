'use server'

import { z } from 'zod'
import { action } from '@/server/action'
import * as plaid from '@/server/plaid'
import * as refunds from '@/server/refunds'
import * as transactions from '@/server/transactions'
import { MAX_AMOUNT } from './amount'

const id = z.string()

export const createTransaction = action(
  z.object({ merchant: z.string(), date: z.string(), amount: z.number().min(0.01).max(MAX_AMOUNT), ownerId: z.string().nullish() }),
  ({ householdId }, input) => transactions.createTransaction(householdId, input)
)

export const updateAmount = action(z.object({ id, amount: z.number().max(MAX_AMOUNT) }), ({ householdId }, input) =>
  transactions.setTransactionAmount(householdId, input)
)

export const setNote = action(z.object({ id, note: z.string().max(500) }), ({ householdId }, input) =>
  transactions.setTransactionNote(householdId, input)
)

export const deleteTransaction = action(z.object({ id }), ({ householdId }, input) =>
  transactions.deleteTransaction(householdId, input)
)

export const setCategory = action(z.object({ id, path: z.string() }), transactions.setTransactionCategory)

export const setSplitAmount = action(
  z.object({ id, partnerAmount: z.number() }),
  transactions.setTransactionSplitAmount
)

export const expectRefund = action(z.object({ id, amount: z.number() }), ({ householdId }, input) =>
  refunds.expectRefund(householdId, input)
)

export const finishRefund = action(z.object({ id, arrived: z.boolean() }), ({ householdId }, input) =>
  refunds.finishRefund(householdId, input)
)

export const removeRefund = action(z.object({ id }), ({ householdId }, input) => refunds.removeRefund(householdId, input))

export const undoRefund = action(
  z.object({ id, refund: z.number().min(0), since: z.string().nullable(), from: z.number(), refundId: id.optional() }),
  ({ householdId }, input) => refunds.undoRefund(householdId, input)
)

export const createLinkToken = action(z.object({}), ({ userId }) => plaid.createPlaidLinkToken(userId, {}), {
  refreshPage: false,
})

export const linkBank = action(
  z.object({ publicToken: z.string(), institutionName: z.string(), accounts: z.array(plaid.linkedAccount), ownerId: z.string().nullish() }),
  ({ householdId }, input) => plaid.linkPlaidItem(householdId, input)
)
