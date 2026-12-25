import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Popover from '@mui/material/Popover'
import TextField from '@mui/material/TextField'
import { Row } from '@/components/ui'
import { fmtMoney, typedMoney } from '@/lib/format'
import { inputText } from '@/lib/sx'
import { shadow } from '@/lib/tokens'
import { askOf, nameOf, type Item } from './model'
import { TODAY } from './sample'

export interface Acts {
  spend: (item: Item, amount: number) => void
  turnOn: (item: Item, day: string) => void
  undo: (item: Item, useId: string) => void
  setOpened: (cardId: string, day: string) => void
}

export function AskButton({
  label,
  ariaLabel,
  field,
  type,
  initial,
  max,
  onSave,
}: {
  label: string
  ariaLabel: string
  field: string
  type: 'date' | 'amount'
  initial: string
  max?: number
  onSave: (typed: string) => void
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [typed, setTyped] = useState(initial)
  const [error, setError] = useState('')
  const isAmount = type === 'amount'

  function save(e: React.FormEvent) {
    e.preventDefault()
    const amount = Number(typed.replace(/[$,]/g, ''))
    if (isAmount && !(amount > 0)) return setError('Enter an amount above zero')
    if (isAmount && max !== undefined && amount > max) return setError(`Only ${fmtMoney(max)} is left`)
    if (!isAmount && (!typed || typed > TODAY)) return setError('Pick a day up to today')
    setAnchor(null)
    onSave(isAmount ? String(amount) : typed)
  }

  return (
    <>
      <Button
        size="small"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        sx={{ flex: 'none' }}
        onClick={(e) => {
          setTyped(initial)
          setError('')
          setAnchor(e.currentTarget)
        }}
      >
        {label}
      </Button>
      <Popover
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { 'aria-label': ariaLabel, sx: { border: '1px solid', borderColor: 'divider', boxShadow: shadow.overlay } } }}
      >
        <Box component="form" noValidate onSubmit={save} sx={{ display: 'grid', gap: 1.5, width: 248, p: 2 }}>
          <TextField
            id="proto-ask"
            label={field}
            type={isAmount ? 'text' : 'date'}
            size="small"
            fullWidth
            autoFocus
            autoComplete="off"
            value={typed}
            error={error !== ''}
            helperText={error}
            onChange={(e) => {
              setTyped(e.target.value)
              setError('')
            }}
            onFocus={(e) => isAmount && e.target.select()}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: isAmount ? { inputMode: 'decimal' } : { max: TODAY } }}
            sx={inputText}
          />
          <Row justify="end" gap={0.5}>
            <Button variant="subtle" size="small" onClick={() => setAnchor(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" size="small">
              Save
            </Button>
          </Row>
        </Box>
      </Popover>
    </>
  )
}

export function UseButton({ item, acts }: { item: Item; acts: Acts }) {
  const ask = askOf(item)
  const name = nameOf(item)
  const { left, nextUse } = item.status
  if (ask === 'never') return null
  if (ask === 'date') {
    return (
      <AskButton label="Mark on" ariaLabel={`Mark ${name} as on`} field="Day you turned it on" type="date" initial={TODAY} onSave={(day) => acts.turnOn(item, day)} />
    )
  }
  if (ask === 'amount') {
    return (
      <AskButton
        label="Use"
        ariaLabel={`Use ${name}`}
        field="Amount used"
        type="amount"
        initial={typedMoney(left ?? 0)}
        max={left ?? undefined}
        onSave={(amount) => acts.spend(item, Number(amount))}
      />
    )
  }
  return (
    <Button size="small" aria-label={`Use ${name}`} onClick={() => acts.spend(item, nextUse ?? 0)}>
      Use
    </Button>
  )
}
