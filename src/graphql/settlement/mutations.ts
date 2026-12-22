import { builder } from '../builder'
import { requireAuth } from '../context'
import { createSettlement, deleteSettlement } from '@/server/split'
import { SettlementType } from './type'

builder.mutationFields((t) => ({
  createSettlement: t.field({
    type: SettlementType,
    args: {
      fromUserId: t.arg.string({ required: true }),
      toUserId: t.arg.string({ required: true }),
      amount: t.arg.float({ required: true }),
      date: t.arg.string({ required: true, description: 'YYYY-MM-DD.' }),
      note: t.arg.string(),
    },
    resolve: (_root, args, ctx) => createSettlement(requireAuth(ctx).householdId, args),
  }),

  deleteSettlement: t.boolean({
    args: { id: t.arg.string({ required: true }) },
    resolve: async (_root, args, ctx) => {
      await deleteSettlement(requireAuth(ctx).householdId, args)
      return true
    },
  }),
}))
