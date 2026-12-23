import type { ComponentMeta } from '../../meta'

export const progressBarMeta = {
  component: 'ProgressBar',
  whenNotToUse: [
    {
      when: 'Setting a height to get a thinner bar',
      why: 'There are two heights, so bars match from screen to screen.',
      instead: '<ProgressBar thin>',
    },
  ],
  aliases: ['meter', 'progress'],
  replaces: ['progress', 'LinearProgress'],
  example: '<ProgressBar value={filedPct} color="chart.spent" thin />',
} satisfies ComponentMeta
