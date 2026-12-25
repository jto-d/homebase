import type { ComponentMeta } from '../../meta'

export const emptyStateMeta = {
  component: 'EmptyState',
  whenNotToUse: [
    {
      when: 'One empty section on a page that has other content',
      why: 'Its padding is sized to stand in for the whole page.',
      instead: '<Typography variant="paragraph"> in that section',
    },
  ],
  aliases: ['no results', 'blank slate', 'placeholder'],
  replaces: [],
  example: '<EmptyState title="No accounts yet" action={<Button variant="outlined">Add account</Button>} />',
} satisfies ComponentMeta
