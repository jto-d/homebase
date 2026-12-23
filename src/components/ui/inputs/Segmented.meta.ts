import type { ComponentMeta } from '../../meta'

export const segmentedMeta = {
  component: 'Segmented',
  whenNotToUse: [
    { when: 'Choosing whose data a page shows', why: 'Every page uses the same person switch.', instead: 'PersonSwitch from src/app/(app)' },
  ],
  aliases: ['tabs', 'toggle', 'segmented control'],
  replaces: ['Tabs', 'ToggleButtonGroup'],
  example: '<Segmented value={view} onChange={setView} options={options} />',
} satisfies ComponentMeta
