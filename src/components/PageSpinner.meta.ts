import type { ComponentMeta } from './meta'

export const pageSpinnerMeta = {
  component: 'PageSpinner',
  whenNotToUse: [{ when: 'A button is waiting', why: 'It fills the page.', instead: "MUI Button's loading prop" }],
  aliases: ['page loading', 'loader'],
  replaces: [],
  example: '<PageSpinner />',
} satisfies ComponentMeta
