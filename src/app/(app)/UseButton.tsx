'use client'

import Button from '@mui/material/Button'
import { perkName, type ListedPerk } from '@/lib/perkList'
import { AskAmount, AskDate } from './AskButton'

export interface PerkActions {
  onUse: (perk: ListedPerk, amount: number) => void
  onTurnOn: (perk: ListedPerk, day: string) => void
}

export function UseButton({ perk, onUse, onTurnOn }: PerkActions & { perk: ListedPerk }) {
  const { terms, status } = perk
  const name = perkName(perk)
  if (terms.period === 'ONCE') {
    return <AskDate text="Mark on" about={name} question="When did you turn it on?" onSave={(day) => onTurnOn(perk, day)} />
  }
  if (!terms.uses) {
    if (status.left === null) return null
    return (
      <AskAmount text="Use" about={name} question="How much did you use?" max={status.left} onSave={(amount) => onUse(perk, amount)} />
    )
  }
  return (
    <Button
      size="small"
      aria-label={`Use, ${name}`}
      onClick={(e) => e.detail < 2 && onUse(perk, status.nextUse ?? 0)}
      sx={{ flex: 'none', minWidth: 0, px: 1, mr: -1 }}
    >
      Use
    </Button>
  )
}
