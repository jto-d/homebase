import type { ComponentMeta } from './meta'

export const monthStepperMeta = {
  component: 'MonthStepper',
  whenNotToUse: [
    { when: 'It is the page heading', why: 'The boxed version is for forms.', instead: 'the title prop, which makes the month the h1' },
  ],
  aliases: ['month picker', 'date picker'],
  replaces: [],
  example: '<MonthStepper title="Budget" value={shown} onChange={go} min={budgetStart} />',
} satisfies ComponentMeta
