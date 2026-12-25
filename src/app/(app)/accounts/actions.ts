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
