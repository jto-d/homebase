import { builder } from '../builder'
import { requireAuth } from '../context'
import { renameAccount } from '@/server/accounts'

builder.mutationFields((t) => ({
  renameAccount: t.boolean({
    args: { id: t.arg.string({ required: true }), name: t.arg.string({ required: true }) },
    resolve: async (_root, args, ctx) => {
      await renameAccount(requireAuth(ctx).householdId, args)
      return true
    },
  }),
}))
