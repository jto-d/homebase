import { useState, useTransition } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { Row, Stack } from '@/components/ui'
import { plural } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { abovePanelInset, inputText, truncate } from '@/lib/sx'
import type { CreditAccount } from '@/server/cards'
import { useHousehold } from '../HouseholdContext'
import { PayerAvatar } from '../transactions/PayerAvatar'
import { cardOptions } from './CardSection'

interface Choice {
  accountId: string
  design: string
  ownerId: string
}

export function ChooseCards({
  accounts,
  started,
  onSave,
}: {
  accounts: CreditAccount[]
  started: boolean
  onSave: (choices: Choice[]) => Promise<boolean>
}) {
  const { me, partner, members } = useHousehold()
  const [open, setOpen] = useState(!started)
  const [designs, setDesigns] = useState<Record<string, string>>({})
  const [owners, setOwners] = useState<Record<string, string>>({})
  const [saving, startSaving] = useTransition()

  const choices = accounts.map(({ id, guess, ownerId }) => ({
    accountId: id,
    design: designs[id] ?? guess ?? '',
    ownerId: ownerId ?? owners[id] ?? (partner ? '' : me.id),
  }))
  const ready = choices.filter((c) => c.design && c.ownerId)

  if (!open) {
    return (
      <Row justify="between" gap={2} sx={{ ...abovePanelInset, py: 1, borderBottom: '1px solid', borderColor: 'divider', typography: 'body', color: 'text.secondary' }}>
        {plural(accounts.length, 'card')} not named yet, so {accounts.length === 1 ? 'it isn’t' : 'they aren’t'} counted here.
        <Button size="small" onClick={() => setOpen(true)}>
          Choose
        </Button>
      </Row>
    )
  }

  const save = () =>
    startSaving(async () => {
      if (await onSave(ready)) startSaving(() => setOpen(false))
    })

  return (
    <Box component="section" aria-label="Choose cards" sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
      <Row justify="between" gap={2} wrap sx={{ ...abovePanelInset, py: 2 }}>
        <Stack gap={0.5} sx={{ flex: '1 1 280px' }}>
          <Typography variant="panelTitle" component="h2">
            Which cards are these?
          </Typography>
          <Typography variant="body" sx={{ color: 'text.secondary', textWrap: 'pretty' }}>
            Homebase guessed from the bank’s names. Check them once, and what they give you shows up here.
          </Typography>
        </Stack>
        <Button variant="contained" loading={saving} disabled={ready.length === 0} onClick={save}>
          Save {ready.length > 0 ? plural(ready.length, 'card') : 'cards'}
        </Button>
      </Row>
      {accounts.map(({ id, name, mask, ownerId }, i) => {
        const { design, ownerId: chosenOwner } = choices[i]!
        const account = mask ? `${name} ending ${mask}` : name
        return (
          <Row key={id} gap={1} sx={{ minHeight: 56, ...abovePanelInset, py: 1, borderTop: '1px solid', borderColor: 'divider' }}>
            {partner && (
              <Box sx={{ width: 26, flex: 'none' }}>
                <PayerAvatar ownerId={ownerId} />
              </Box>
            )}
            <Box sx={{ flex: 1, minWidth: 0, typography: 'body' }}>
              <Box title={name} sx={truncate}>
                {name}
              </Box>
              {mask && <Box sx={{ typography: 'label', color: 'text.secondary' }}>•{mask}</Box>}
            </Box>
            <Stack gap={1} sx={{ width: { xs: 176, sm: 232 }, flex: 'none' }}>
              <TextField
                select
                size="small"
                fullWidth
                value={design}
                onChange={(e) => setDesigns({ ...designs, [id]: e.target.value })}
                slotProps={{ select: { displayEmpty: true, inputProps: { 'aria-label': `Card for ${account}` } } }}
                sx={inputText}
              >
                <MenuItem value="">Not chosen</MenuItem>
                {cardOptions}
              </TextField>
              {design && ownerId === null && partner && (
                <TextField
                  select
                  size="small"
                  fullWidth
                  value={chosenOwner}
                  onChange={(e) => setOwners({ ...owners, [id]: e.target.value })}
                  slotProps={{ select: { displayEmpty: true, inputProps: { 'aria-label': `Whose card is ${account}` } } }}
                  sx={inputText}
                >
                  <MenuItem value="" disabled>
                    Whose card is it?
                  </MenuItem>
                  {members.map((m) => (
                    <MenuItem key={m.id} value={m.id}>
                      {memberLabel(m)}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            </Stack>
          </Row>
        )
      })}
    </Box>
  )
}
