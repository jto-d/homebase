'use server'

import { z } from 'zod'
import { action } from '@/server/action'
import * as briefing from '@/server/briefing'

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
