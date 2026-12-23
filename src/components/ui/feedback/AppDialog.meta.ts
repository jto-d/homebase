import type { ComponentMeta } from '../../meta'

export const appDialogMeta = {
  component: 'AppDialog',
  whenNotToUse: [],
  aliases: ['modal', 'dialog', 'popup'],
  replaces: ['dialog', 'Dialog'],
  example: '<AppDialog open={open} onClose={onClose} title="Settle up" width={420}>…</AppDialog>',
} satisfies ComponentMeta
