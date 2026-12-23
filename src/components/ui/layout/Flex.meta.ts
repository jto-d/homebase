import type { ComponentMeta } from '../../meta'

export const rowMeta = {
  component: 'Row',
  whenNotToUse: [],
  aliases: ['HStack', 'inline'],
  replaces: [],
  example: '<Row justify="between" gap={1.5}>…</Row>',
} satisfies ComponentMeta

export const stackMeta = {
  component: 'Stack',
  whenNotToUse: [
    {
      when: 'Laying things out side by side',
      why: '`<Stack direction="row">` is a second way to write Row, and Row already centers its children.',
      instead: '<Row>',
    },
  ],
  aliases: ['VStack', 'column'],
  replaces: [],
  example: '<Stack gap={3}>…</Stack>',
} satisfies ComponentMeta

export const flexMeta = {
  component: 'Flex',
  whenNotToUse: [],
  aliases: ['flexbox'],
  replaces: [],
  example: '<Flex direction={direction} align="center">…</Flex>',
} satisfies ComponentMeta
