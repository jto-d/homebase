'use server'

import { z } from 'zod'
import { action } from '@/server/action'
import { createSignInToken, resumeSync } from '@/server/plaid'

const bank = z.object({ id: z.string() })

export const startBankSignIn = action(
  bank,
  ({ householdId, userId }, { id }) => createSignInToken(householdId, userId, id),
  { refreshPage: false }
)

export const finishBankSignIn = action(bank, ({ householdId }, { id }) => resumeSync(householdId, id))
