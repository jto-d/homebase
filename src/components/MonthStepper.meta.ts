import type { ComponentMeta } from './meta'

export const monthStepperMeta = {
  component: 'MonthStepper',
  whenNotToUse: [],
  aliases: ['month picker', 'date picker'],
  replaces: [],
  example: '<MonthStepper value={shown} onChange={go} min={budgetStart} />',
} satisfies ComponentMeta
