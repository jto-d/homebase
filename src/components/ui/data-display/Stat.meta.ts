import type { ComponentMeta } from '../../meta'

export const statMeta = {
  component: 'Stat',
  whenNotToUse: [],
  limits: { maxPerView: { prop: 'hero', value: true, max: 1 } },
  aliases: ['metric', 'KPI', 'figure'],
  replaces: [],
  example: '<Stat hero label="Net worth" value={fmtNet(total)} />',
} satisfies ComponentMeta
