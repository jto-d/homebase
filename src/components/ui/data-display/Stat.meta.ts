import type { ComponentMeta } from '../../meta'
import { layoutKeys } from '../../../lib/sx.ts'

export const statMeta = {
  component: 'Stat',
  whenNotToUse: [],
  limits: { maxPerView: { prop: 'size', value: 'hero', max: 1 } },
  allowedStyles: layoutKeys,
  aliases: ['metric', 'KPI', 'figure'],
  replaces: [],
  example: '<Stat size="xl" label="Net worth" value={fmtNet(total)} />',
} satisfies ComponentMeta
