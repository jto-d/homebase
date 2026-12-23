import type { ComponentMeta } from '../../meta'
import { layoutKeys } from '../../../lib/sx.ts'

export const appDialogMeta = {
  component: 'AppDialog',
  whenNotToUse: [],
  allowedStyles: layoutKeys,
  aliases: ['modal', 'dialog', 'popup'],
  replaces: ['dialog', 'Dialog'],
  example: '<AppDialog open={open} onClose={onClose} title="Settle up" width={420}>…</AppDialog>',
} satisfies ComponentMeta
