import { builder } from '../builder'

// HouseholdInvite itself is not exposed: nothing on the client browses invites.
export const HouseholdInvitePayload = builder.simpleObject('HouseholdInvitePayload', {
  fields: (t) => ({
    code: t.string(),
    url: t.string(),
  }),
})
