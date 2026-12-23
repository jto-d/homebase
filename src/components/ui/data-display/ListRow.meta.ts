import type { ComponentMeta } from '../../meta'
import { layoutKeys } from '../../../lib/sx.ts'

export const listRowMeta = {
  component: 'ListRow',
  whenNotToUse: [
    {
      when: 'A row that needs its own side padding',
      why: 'Headers, rows and footers share one 20px inset, so a row with its own padding stops lining up.',
      instead: '<ListRow> with its default padding',
    },
    {
      when: 'Setting `hover` on a row that does nothing when clicked',
      why: '`hover` also shows a pointer cursor, which promises an action.',
      instead: '<ListRow> without `hover`',
    },
  ],
  allowedStyles: layoutKeys,
  aliases: ['list item', 'table row'],
  replaces: ['ListItem'],
  example: '<ListRow key={s.id} last={i === settlements.length - 1}>…</ListRow>',
} satisfies ComponentMeta
