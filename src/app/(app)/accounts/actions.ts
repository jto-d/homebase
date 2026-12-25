'use server'

import { z } from 'zod'
import { action } from '@/server/action'
import {
  addManualAccount as addManual,
  deleteManualAccount as deleteManual,
  renameAccount as rename,
  setManualBalance as setBalance,
} from '@/server/accounts'
import { chooseCard as choose, setCardOpened as setOpened } from '@/server/cards'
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

export const chooseCard = action(
  z.object({ accountId: z.string(), design: z.string().nullable(), ownerId: z.string() }),
  ({ householdId }, input) => choose(householdId, input)
)

export const setCardOpened = action(
  z.object({ cardId: z.string(), day: z.string().nullable() }),
  ({ householdId }, input) => setOpened(householdId, input)
)
