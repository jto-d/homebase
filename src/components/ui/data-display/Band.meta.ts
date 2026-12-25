import type { ComponentMeta } from '../../meta'

export const bandMeta = {
  component: 'Band',
  whenNotToUse: [
    {
      when: 'Titling a block that isn’t a list',
      why: 'A band sticks to the top while its rows scroll by, which only makes sense above rows.',
      instead: 'PanelSection from src/app/(app)',
    },
    {
      when: 'Over a long list inside a SurfaceCard, Collapse or ExitList',
      why: 'They hide what overflows, so the band stops sticking.',
      instead: 'the list outside them',
    },
  ],
  aliases: ['group header', 'sticky header', 'day header'],
  replaces: [],
  example: '<Band title="Mon, Dec 21">{fmtMoney(total)}</Band>',
} satisfies ComponentMeta
