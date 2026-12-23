import type { ComponentMeta } from '../../meta'
import { layoutKeys } from '../../../lib/sx.ts'

export const dotMeta = {
  component: 'Dot',
  whenNotToUse: [],
  allowedStyles: layoutKeys,
  aliases: ['legend marker', 'status dot', 'bullet'],
  replaces: [],
  example: '<Dot size={9} color="chart.spent" />',
} satisfies ComponentMeta
