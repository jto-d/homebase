import type { ComponentMeta } from '../../meta'
import { layoutKeys } from '../../../lib/sx.ts'

export const panelHeaderMeta = {
  component: 'PanelHeader',
  whenNotToUse: [],
  allowedStyles: layoutKeys,
  aliases: ['card header', 'panel title'],
  replaces: ['CardHeader'],
  example: '<PanelHeader icon="wallet" title="Income" subtitle="Net, monthly" />',
} satisfies ComponentMeta
