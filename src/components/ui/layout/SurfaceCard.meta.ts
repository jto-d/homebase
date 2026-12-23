import type { ComponentMeta } from '../../meta'
import { layoutKeys } from '../../../lib/sx.ts'

export const surfaceCardMeta = {
  component: 'SurfaceCard',
  whenNotToUse: [],
  allowedStyles: layoutKeys,
  aliases: ['card', 'panel', 'tile'],
  replaces: ['Card'],
  example: '<SurfaceCard>…</SurfaceCard>',
} satisfies ComponentMeta
