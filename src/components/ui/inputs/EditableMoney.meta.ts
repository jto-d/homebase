import type { ComponentMeta } from '../../meta'
import { layoutKeys } from '../../../lib/sx.ts'

export const editableMoneyMeta = {
  component: 'EditableMoney',
  whenNotToUse: [
    {
      when: 'An amount added up from other rows',
      why: 'There is nothing to save it to: a category with line items gets its number from them.',
      instead: '<Typography variant="bodyStrong">',
    },
  ],
  allowedStyles: layoutKeys,
  aliases: ['amount field', 'inline money input'],
  replaces: [],
  example: '<EditableMoney label={src.label} value={src.amount} onChange={(v) => onSetAmount(src.id, v)} weight={600} />',
} satisfies ComponentMeta
