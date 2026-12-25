'use server'

import { z } from 'zod'
import { action } from '@/server/action'
import {
  addManualAccount as addManual,
  deleteManualAccount as deleteManual,
  renameAccount as rename,
  setManualBalance as setBalance,
} from '@/server/accounts'
import {
  chooseCards as choose,
  markPerkUsed as markUsed,
  setCardOpened as setOpened,
  setPerkSetUp as setSetUp,
  undoPerkUse as undoUse,
} from '@/server/cards'
import {
  deleteRedemption as deleteRedeemed,
  restorePointsBalance as restoreBalance,
  restoreRedemption as restoreRedeemed,
  saveRedemption as saveRedeemed,
  setPointsBalance as setPoints,
} from '@/server/points'
import { ACCOUNT_TYPE_NAMES, MAX_BALANCE } from '@/lib/accountTypes'
import { createPlaidLinkToken, linkedAccount, linkPlaidItem } from '@/server/plaid'

const amount = z.number().min(0).max(MAX_BALANCE)

export const createInvestmentLinkToken = action(
  z.object({}),
  ({ userId }) => createPlaidLinkToken(userId, { investments: true }),
  { refreshPage: false }
)

export const linkInvestmentAccount = action(
  z.object({ publicToken: z.string(), institutionName: z.string(), accounts: z.array(linkedAccount), ownerId: z.string().nullish() }),
  ({ householdId }, input) => linkPlaidItem(householdId, { ...input, investmentsOnly: true })
)

export const renameAccount = action(
  z.object({ id: z.string(), name: z.string() }),
  ({ householdId }, input) => rename(householdId, input),
  { refreshPage: false }
)

export const addManualAccount = action(
  z.object({ name: z.string(), type: z.enum(ACCOUNT_TYPE_NAMES), amount, ownerId: z.string().nullable() }),
  ({ householdId }, input) => addManual(householdId, input)
)

export const setManualBalance = action(
  z.object({ id: z.string(), amount }),
  ({ householdId }, input) => setBalance(householdId, input)
)

export const deleteManualAccount = action(
  z.object({ id: z.string() }),
  ({ householdId }, { id }) => deleteManual(householdId, id)
)

export const chooseCards = action(
  z.array(z.object({ accountId: z.string(), design: z.string().nullable(), ownerId: z.string() })),
  ({ householdId }, choices) => choose(householdId, choices)
)

export const setCardOpened = action(
  z.object({ cardId: z.string(), day: z.string().nullable() }),
  ({ householdId }, input) => setOpened(householdId, input)
)

const perk = { cardId: z.string(), perkKey: z.string() }

export const markPerkUsed = action(
  z.object({ ...perk, day: z.string(), amount: z.number().optional() }),
  async (viewer, input) => {
    const { useId, amount: used } = await markUsed(viewer, input)
    return { useId, amount: used }
  }
)

export const undoPerkUse = action(
  z.object({ useId: z.string() }),
  ({ householdId }, input) => undoUse(householdId, input)
)

export const setPerkSetUp = action(
  z.object({ ...perk, day: z.string().nullable() }),
  ({ householdId }, input) => setSetUp(householdId, input)
)

export const setPointsBalance = action(
  z.object({ programId: z.string(), balance: z.number(), day: z.string() }),
  ({ householdId }, input) => setPoints(householdId, input)
)

export const restorePointsBalance = action(
  z.object({ programId: z.string(), savedBalance: z.int().nullable(), typedOn: z.string().nullable() }),
  ({ householdId }, input) => restoreBalance(householdId, input)
)

const redemption = { programId: z.string(), what: z.string(), points: z.number(), day: z.string() }

export const saveRedemption = action(
  z.object({ ...redemption, id: z.string().optional() }),
  ({ householdId }, input) => saveRedeemed(householdId, input)
)

export const deleteRedemption = action(
  z.object({ id: z.string() }),
  ({ householdId }, input) => deleteRedeemed(householdId, input)
)

export const restoreRedemption = action(
  z.object({
    ...redemption,
    id: z.string(),
    cashPrice: z.string().nullable(),
    ownerId: z.string().nullable(),
    createdAt: z.iso.datetime(),
  }),
  ({ householdId }, input) => restoreRedeemed(householdId, input)
)
