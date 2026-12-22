'use server'

import { z } from 'zod'
import { action } from '@/server/action'
import { renameAccount as rename } from '@/server/accounts'
import { createPlaidLinkToken, linkPlaidItem } from '@/server/plaid'

// Refreshing this page calls Plaid for live balances, so only linking does it.

export const createInvestmentLinkToken = action(
  z.object({}),
  ({ userId }) => createPlaidLinkToken(userId, { investments: true }),
  { refreshPage: false }
)

/** Links for balances and holdings only, never transactions. */
export const linkInvestmentAccount = action(
  z.object({ publicToken: z.string(), institutionName: z.string(), ownerId: z.string().nullish() }),
  ({ householdId }, input) => linkPlaidItem(householdId, { ...input, investmentsOnly: true })
)

export const renameAccount = action(
  z.object({ id: z.string(), name: z.string() }),
  ({ householdId }, input) => rename(householdId, input),
  { refreshPage: false }
)
