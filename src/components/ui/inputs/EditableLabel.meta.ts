import type { ComponentMeta } from '../../meta'

export const editableLabelMeta = {
  component: 'EditableLabel',
  whenNotToUse: [],
  aliases: ['inline edit', 'rename'],
  replaces: [],
  example: '<EditableLabel value={name} onChange={onRename} size={14} weight={600} />',
} satisfies ComponentMeta
