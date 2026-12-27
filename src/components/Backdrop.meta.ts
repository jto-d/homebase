import type { ComponentMeta } from './meta'

export const backdropMeta = {
  component: 'Backdrop',
  whenNotToUse: [
    {
      when: 'Coloring a card, a button or a graph',
      why: 'The gradient is the one color outside the page. Everything on the page is black, grey or red.',
      instead: 'a role from DESIGN.md',
    },
  ],
  aliases: ['gradient', 'page background', 'wash'],
  replaces: [],
  example: '<Backdrop />',
} satisfies ComponentMeta

export const colorSwitchMeta = {
  component: 'ColorSwitch',
  whenNotToUse: [],
  aliases: ['theme picker', 'color picker', 'swatches', 'palettes'],
  replaces: [],
  example: '<ColorSwitch />',
} satisfies ComponentMeta
