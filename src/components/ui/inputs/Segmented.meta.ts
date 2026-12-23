import type { ComponentMeta } from '../../meta'

export const segmentedMeta = {
  component: 'Segmented',
  whenNotToUse: [],
  aliases: ['tabs', 'toggle', 'segmented control'],
  replaces: ['Tabs', 'ToggleButtonGroup'],
  example: '<Segmented value={view} onChange={setView} options={options} />',
} satisfies ComponentMeta
