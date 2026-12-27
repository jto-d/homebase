import type { ComponentMeta } from '../../meta'

export const boneMeta = {
  component: 'Bone',
  whenNotToUse: [
    { when: 'A button is waiting', why: 'The button is already on screen.', instead: "MUI Button's loading prop" },
    {
      when: 'Another month or person is loading',
      why: 'The old rows are still there to read.',
      instead: 'LoadingArea, which dims them',
    },
  ],
  aliases: ['skeleton', 'placeholder', 'shimmer', 'page loading', 'loader'],
  replaces: ['Skeleton'],
  example: '<Bone type="bodyStrong" width={120} />',
} satisfies ComponentMeta
