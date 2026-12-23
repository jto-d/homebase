import type { ComponentMeta } from './meta'

export const memberAvatarMeta = {
  component: 'MemberAvatar',
  whenNotToUse: [],
  aliases: ['avatar', 'person badge', 'owner'],
  replaces: ['Avatar'],
  example: '<MemberAvatar member={me} size={28} />',
} satisfies ComponentMeta
