import { useState } from 'react'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import { Stack } from '@/components/ui'
import { CARD_CATALOG } from '@/lib/cardCatalog'
import { today } from '@/lib/date'
import { memberLabel } from '@/lib/members'
import { inputText } from '@/lib/sx'
import type { Account } from '@/server/accounts'
import type { Card } from '@/server/cards'
import { useHousehold } from '../HouseholdContext'
import { PanelSection } from '../PanelSection'

export type LinkedCard = Pick<Card, 'accountId' | 'design' | 'ownerId' | 'openedOn'> & { id: string | null }

export interface CardEdits {
  onChoose: (design: string | null, ownerId: string) => void
  onOpened: (cardId: string, day: string | null) => void
}

export function CardSection({
  account,
  card,
  onChoose,
  onOpened,
}: CardEdits & { account: Account; card: LinkedCard | undefined }) {
  const { me, partner, members } = useHousehold()
  const [unsaved, setUnsaved] = useState('')
  const [typed, setTyped] = useState<string | null>(null)
  const [unfinished, setUnfinished] = useState(false)
  const ownerId = card?.ownerId ?? account.ownerId ?? (partner ? '' : me.id)
  const design = card?.design ?? unsaved
  const openedOn = card?.openedOn ?? ''
  const isIncomplete = unfinished && !openedOn

  function choose(next: string, owner: string) {
    const needsOwner = next !== '' && owner === ''
    setUnsaved(needsOwner ? next : '')
    if (!next) setUnfinished(false)
    if (!needsOwner && (next || card)) onChoose(next || null, owner)
  }

  function commitOpened(input: HTMLInputElement) {
    setUnfinished(input.validity.badInput)
    setTyped(null)
    if (input.validity.badInput || !card?.id || typed === null || typed === openedOn) return
    onOpened(card.id, typed || null)
  }

  return (
    <PanelSection title="Card">
      <Stack gap={2} sx={{ mt: 1 }}>
        <TextField
          id="account-card"
          label="Which card is this?"
          size="small"
          fullWidth
          select
          value={design}
          onChange={(e) => choose(e.target.value, ownerId)}
          helperText={!design && 'Pick one to keep track of its perks.'}
          slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
          sx={inputText}
        >
          <MenuItem value="">Not chosen</MenuItem>
          {CARD_CATALOG.map(({ slug, name }) => (
            <MenuItem key={slug} value={slug}>
              {name}
            </MenuItem>
          ))}
        </TextField>
        {design && partner && account.ownerId === null && (
          <TextField
            id="account-card-owner"
            label="Whose card is it?"
            size="small"
            fullWidth
            select
            value={ownerId}
            onChange={(e) => choose(design, e.target.value)}
            helperText={!ownerId && 'Pick a person to save the card.'}
            slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
            sx={inputText}
          >
            {!ownerId && (
              <MenuItem value="" disabled>
                Not chosen
              </MenuItem>
            )}
            {members.map((m) => (
              <MenuItem key={m.id} value={m.id}>
                {memberLabel(m)}
              </MenuItem>
            ))}
          </TextField>
        )}
        {card && (
          <TextField
            id="account-card-opened"
            label="Date opened"
            type="date"
            size="small"
            fullWidth
            disabled={card.id === null}
            value={typed ?? openedOn}
            onChange={(e) => setTyped(e.target.value)}
            onBlur={(e) => e.target instanceof HTMLInputElement && commitOpened(e.target)}
            onKeyDown={(e) => e.key === 'Enter' && e.target instanceof HTMLElement && e.target.blur()}
            error={isIncomplete}
            helperText={isIncomplete ? 'Enter the full date' : 'Some perks reset each year on this date.'}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today() } }}
            sx={inputText}
          />
        )}
      </Stack>
    </PanelSection>
  )
}
