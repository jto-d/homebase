import { builder } from '../builder'
import { requireAuth } from '../context'
import { HouseholdInvitePayload } from './type'
import { createInviteLink } from '@/server/household'

builder.mutationField('createHouseholdInvite', (t) =>
  t.field({
    type: HouseholdInvitePayload,
    resolve: (_root, _args, ctx) => createInviteLink(requireAuth(ctx)),
  })
)
