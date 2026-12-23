import type { ComponentMeta } from '../../meta'
import { layoutKeys } from '../../../lib/sx.ts'

export const eyebrowMeta = {
  component: 'Eyebrow',
  whenNotToUse: [
    {
      when: 'Making the label smaller for a tight column',
      why: 'Section and column labels are one size everywhere, and 11px is already the smallest type we use.',
      instead: '<Eyebrow> at its own size',
    },
  ],
  allowedStyles: layoutKeys,
  aliases: ['overline', 'section label', 'column header'],
  replaces: [],
  example: '<Eyebrow>Balance</Eyebrow>',
} satisfies ComponentMeta
