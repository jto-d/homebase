import type { ComponentMeta } from './meta'

export const backdropMeta = {
  component: 'Backdrop',
  whenNotToUse: [
    {
      when: 'Coloring a card, a button or a graph',
      why: 'The gradient stays behind the page. Graphs and avatars use its shades, and cards and buttons stay black, grey or white.',
      instead: 'chart.* for graphs, or another role from DESIGN.md',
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
