import type { ComponentMeta } from './meta'

export const linkBankDialogMeta = {
  component: 'LinkBankDialog',
  whenNotToUse: [],
  aliases: ['Plaid', 'connect bank'],
  replaces: [],
  example: '<LinkBankDialog open={linkOpen} onClose={() => setLinkOpen(false)} members={members} meId={me.id} createLinkToken={createLinkToken} onLinked={onLinked} />',
} satisfies ComponentMeta
