import { builder } from '../builder'
import { requireAuth } from '../context'
import { accounts } from '@/server/accounts'
import { Account } from './type'

builder.queryFields((t) => ({
  /** Live balances and holdings — see `accounts` in src/server/accounts.ts. */
  accounts: t.field({
    type: [Account],
    resolve: (_root, _args, ctx) => accounts(requireAuth(ctx).householdId),
  }),
}))
