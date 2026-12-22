import { builder } from '../builder'
import { requireAuth } from '../context'
import { prisma } from '@/lib/prisma'
import { createPlaidLinkToken, linkPlaidItem, syncPlaidTransactions, unlinkPlaidItem } from '@/server/plaid'
import { PlaidSyncResult } from './type'

builder.mutationFields((t) => ({
  createPlaidLinkToken: t.string({
    args: {
      investments: t.arg.boolean({ description: 'Link for balances/holdings (brokerage) rather than transactions.' }),
    },
    resolve: (_root, args, ctx) => createPlaidLinkToken(requireAuth(ctx).userId, args),
  }),

  linkPlaidItem: t.prismaField({
    type: 'PlaidItem',
    args: {
      publicToken: t.arg.string({ required: true }),
      institutionName: t.arg.string({ required: true }),
      ownerId: t.arg.string({ description: 'Who this account belongs to. Omit for joint.' }),
      investmentsOnly: t.arg.boolean({ description: 'Excludes this item from transaction sync.' }),
    },
    resolve: async (query, _root, args, ctx) => {
      const { id } = await linkPlaidItem(requireAuth(ctx).householdId, args)
      return prisma.plaidItem.findUniqueOrThrow({ ...query, where: { id } })
    },
  }),

  unlinkPlaidItem: t.boolean({
    args: { id: t.arg.string({ required: true }) },
    resolve: async (_root, args, ctx) => {
      await unlinkPlaidItem(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  /** Pull new and changed transactions from every linked bank — see src/server/plaid.ts. */
  syncPlaidTransactions: t.field({
    type: PlaidSyncResult,
    resolve: (_root, _args, ctx) => syncPlaidTransactions(requireAuth(ctx).householdId),
  }),
}))
