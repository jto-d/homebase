import { builder } from '../builder'
import { requireAuth } from '../context'
import { SplitPagePayload } from './type'
import { splitMonth } from '@/server/split'

builder.queryFields((t) => ({
  /** Who owes who — see `splitMonth` in src/server/split.ts. */
  splitPage: t.field({
    type: SplitPagePayload,
    args: {
      year: t.arg.int({ required: true }),
      month: t.arg.int({ required: true, description: '1-based: 1 = January.' }),
    },
    resolve: (_root, args, ctx) => splitMonth(requireAuth(ctx).householdId, args),
  }),
}))
