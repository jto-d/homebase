import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { Row, Stack, SurfaceCard } from '@/components/ui'
import { CARD_CATALOG } from '@/lib/cardCatalog'
import { plural } from '@/lib/format'
import { inputText, truncate } from '@/lib/sx'
import { PayerAvatar } from '../../(app)/transactions/PayerAvatar'
import { quiet, topLine } from './parts'
import type { Unnamed } from './sample'

export function ChooseCards({ accounts, started, onSave }: { accounts: Unnamed[]; started: boolean; onSave: (picked: Record<string, string>) => void }) {
  const [picks, setPicks] = useState<Record<string, string>>(() => Object.fromEntries(accounts.map((a) => [a.id, a.guess])))
  const [open, setOpen] = useState(!started)
  const ready = accounts.filter((a) => picks[a.id])

  if (!open) {
    return (
      <Row justify="between" gap={2} sx={{ typography: 'body', ...quiet }}>
        {plural(accounts.length, 'card')} not named yet, so {accounts.length === 1 ? 'its' : 'their'} perks aren’t here.
        <Button size="small" onClick={() => setOpen(true)}>Choose</Button>
      </Row>
    )
  }

  return (
    <SurfaceCard>
      <Row justify="between" gap={2} wrap sx={{ px: 2.5, py: 2 }}>
        <Stack gap={0.5} sx={{ flex: '1 1 280px' }}>
          <Typography variant="panelTitle" component="h2">Which cards are these?</Typography>
          <Typography variant="body" sx={{ ...quiet, textWrap: 'pretty' }}>
            Homebase guessed from the bank’s names. Check them once, and their perks show up here.
          </Typography>
        </Stack>
        <Button
          variant="contained"
          disabled={ready.length === 0}
          onClick={() => {
            setOpen(false)
            onSave(picks)
          }}
        >
          Save {plural(ready.length, 'card')}
        </Button>
      </Row>
      {accounts.map((a) => (
        <Row key={a.id} gap={1} sx={{ minHeight: 56, px: 2.5, py: 1, ...topLine }}>
          <PayerAvatar ownerId={a.ownerId} />
          <Box sx={{ flex: 1, minWidth: 0, typography: 'body' }}>
            <Box title={a.name} sx={truncate}>{a.name}</Box>
            <Box sx={{ typography: 'label', ...quiet }}>•{a.mask}</Box>
          </Box>
          <TextField
            id={`proto-pick-${a.id}`}
            select
            size="small"
            value={picks[a.id]}
            onChange={(e) => setPicks({ ...picks, [a.id]: e.target.value })}
            slotProps={{ select: { displayEmpty: true, inputProps: { 'aria-label': `Card for ${a.name} ending ${a.mask}` } } }}
            sx={{ width: { xs: 176, sm: 232 }, flex: 'none', ...inputText }}
          >
            <MenuItem value="">Not chosen</MenuItem>
            {CARD_CATALOG.map(({ slug, name }) => (
              <MenuItem key={slug} value={slug}>{name}</MenuItem>
            ))}
          </TextField>
        </Row>
      ))}
    </SurfaceCard>
  )
}
