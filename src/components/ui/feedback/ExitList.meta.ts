import type { ComponentMeta } from '../../meta'

export const exitListMeta = {
  component: 'ExitList',
  whenNotToUse: [
    {
      when: 'The whole list is replaced, as when the month or person changes',
      why: 'Every old item would collapse at once.',
      instead: 'a key on ExitList that changes with it',
    },
    {
      when: 'The list can hold hundreds of rows',
      why: 'Each item gets its own wrapper.',
      instead: 'plain rows that leave at once',
    },
  ],
  aliases: ['exit animation', 'remove row', 'transition group'],
  replaces: [],
  example: '<ExitList key={ownerId}>{lines.map((l) => <Line key={l.id} line={l} />)}</ExitList>',
} satisfies ComponentMeta
