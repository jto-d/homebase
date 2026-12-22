'use server'

import { z } from 'zod'
import { action, monthFields } from '@/server/action'
import * as household from '@/server/household'

export const setBudgetStart = action(z.object(monthFields), ({ householdId }, input) =>
  household.setBudgetStart(householdId, input)
)

export const createInviteLink = action(z.object({}), (viewer) => household.createInviteLink(viewer), {
  refreshPage: false,
})
