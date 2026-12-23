import type { ComponentMeta } from '../../meta'

export const panelHeaderMeta = {
  component: 'PanelHeader',
  whenNotToUse: [],
  aliases: ['card header', 'panel title'],
  replaces: ['CardHeader'],
  example: '<PanelHeader icon="wallet" title="Income" subtitle="Net, monthly" />',
} satisfies ComponentMeta
