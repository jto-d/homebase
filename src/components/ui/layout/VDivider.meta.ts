import type { ComponentMeta } from '../../meta'
import { layoutKeys } from '../../../lib/sx.ts'

export const vDividerMeta = {
  component: 'VDivider',
  whenNotToUse: [],
  allowedStyles: layoutKeys,
  aliases: ['separator', 'vertical rule'],
  replaces: [],
  example: '<VDivider sx={{ my: 0.75 }} />',
} satisfies ComponentMeta
