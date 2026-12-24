import type { ComponentMeta } from '../../meta'

export const chevronMeta = {
  component: 'Chevron',
  whenNotToUse: [
    { when: 'It opens a page or steps through months', why: 'It would not turn.', instead: "MUI's ChevronRight icon" },
  ],
  aliases: ['disclosure arrow', 'expand icon', 'caret'],
  replaces: [],
  example: '<Chevron open={open} />',
} satisfies ComponentMeta
