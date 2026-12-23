import type { ComponentMeta } from '../../meta'
import { layoutKeys } from '../../../lib/sx.ts'

export const editableLabelMeta = {
  component: 'EditableLabel',
  whenNotToUse: [],
  allowedStyles: layoutKeys,
  aliases: ['inline edit', 'rename'],
  replaces: [],
  example: '<EditableLabel value={name} onChange={onRename} size={14} weight={600} />',
} satisfies ComponentMeta
