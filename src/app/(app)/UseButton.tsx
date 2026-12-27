'use client'

import Button from '@mui/material/Button'
import type { CatalogPerk } from '@/lib/cardCatalog'
import { perkName, type ListedPerk } from '@/lib/perkList'
import { AskAmount, AskDate } from './AskButton'

export interface PerkActions {
  onUse: (perk: ListedPerk, amount: number) => void
  onTurnOn: (perk: ListedPerk, day: string) => void
}

export function SpendButton({
  terms,
  left,
  nextUse,
  outlined,
  onSpend,
}: {
  terms: CatalogPerk
  left: number | null
  nextUse: number | null
  outlined?: boolean
  onSpend: (amount: number) => void
}) {
  const name = perkName({ terms })
  if (!terms.uses) {
    if (left === null) return null
    return <AskAmount text="Use" about={name} question="How much did you use?" max={left} outlined={outlined} onSave={onSpend} />
  }
  return (
    <Button
      size="small"
      variant={outlined ? 'outlined' : 'text'}
      aria-label={`Use, ${name}`}
      onClick={(e) => e.detail < 2 && onSpend(nextUse ?? 0)}
      sx={{ flex: 'none', ...(!outlined && { minWidth: 0, px: 1, mr: -1 }) }}
    >
      Use
    </Button>
  )
}

export function UseButton({ perk, outlined, onUse, onTurnOn }: PerkActions & { perk: ListedPerk; outlined?: boolean }) {
  const { terms, status } = perk
  if (terms.period === 'ONCE') {
    return (
      <AskDate
        text="Mark on"
        about={perkName(perk)}
        question="When did you turn it on?"
        outlined={outlined}
        onSave={(day) => onTurnOn(perk, day)}
      />
    )
  }
  return <SpendButton terms={terms} left={status.left} nextUse={status.nextUse} outlined={outlined} onSpend={(amount) => onUse(perk, amount)} />
}
