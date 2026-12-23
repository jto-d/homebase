import type { ComponentMeta } from '../../meta'
import { layoutKeys } from '../../../lib/sx.ts'

export const catGlyphMeta = {
  component: 'CatGlyph',
  whenNotToUse: [],
  allowedStyles: layoutKeys,
  aliases: ['category icon', 'icon tile'],
  replaces: [],
  example: '<CatGlyph icon={icon} size={26} />',
} satisfies ComponentMeta
