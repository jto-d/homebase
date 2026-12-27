'use client'

import { useId, useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Popover from '@mui/material/Popover'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Stack } from '@/components/ui'
import { parseMoney } from '@/lib/budget'
import { today } from '@/lib/date'
import { fmtShortMoney, typedMoney } from '@/lib/format'
import { inputText } from '@/lib/sx'
import { shadow } from '@/lib/tokens'

function AskButton({
  text,
  about,
  question,
  hint,
  start,
  isValid,
  onSave,
  slotProps,
  type,
  outlined,
}: {
  text: string
  about: string
  question: string
  hint?: string
  start: () => string
  isValid: (value: string) => boolean
  onSave: (value: string) => void
  outlined?: boolean
} & Pick<React.ComponentProps<typeof TextField>, 'slotProps' | 'type'>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [value, setValue] = useState('')
  const id = useId()
  const hasKeyboard = useMediaQuery('(pointer: fine)', { noSsr: true })
  const isBad = !isValid(value)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (isBad || !anchor) return
    setAnchor(null)
    onSave(value)
  }

  return (
    <>
      <Button
        size="small"
        variant={outlined ? 'outlined' : 'text'}
        aria-label={`${text}, ${about}`}
        aria-haspopup="dialog"
        onClick={(e) => {
          setValue(start())
          setAnchor(e.currentTarget)
        }}
        sx={{ flex: 'none', whiteSpace: 'nowrap', ...(!outlined && { minWidth: 0, px: 1, mr: -1 }) }}
      >
        {text}
      </Button>
      <Popover
        anchorEl={anchor}
        open={anchor != null}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-labelledby': id,
            sx: { mt: 0.5, width: 264, border: '1px solid', borderColor: 'divider', boxShadow: shadow.overlay },
          },
        }}
      >
        <Stack component="form" gap={1.5} onSubmit={submit} sx={{ p: 2 }}>
          <Typography id={id} variant="bodyStrong">
            {question}
          </Typography>
          <TextField
            autoFocus={hasKeyboard}
            size="small"
            fullWidth
            type={type}
            autoComplete="off"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={(e) => type !== 'date' && e.target.select()}
            helperText={hint}
            slotProps={{ ...slotProps, htmlInput: { 'aria-labelledby': id, ...slotProps?.htmlInput } }}
            sx={inputText}
          />
          <Button type="submit" variant="contained" size="small" disabled={isBad}>
            Save
          </Button>
        </Stack>
      </Popover>
    </>
  )
}

interface AskProps {
  text: string
  about: string
  question: string
  outlined?: boolean
}

export function AskDate({ saved, onSave, ...words }: AskProps & { saved?: string | null; onSave: (day: string) => void }) {
  return (
    <AskButton
      {...words}
      type="date"
      start={() => saved ?? today()}
      isValid={(day) => day !== '' && day <= today()}
      onSave={onSave}
      slotProps={{ htmlInput: { max: today() } }}
    />
  )
}

export function AskAmount({ max, onSave, ...words }: AskProps & { max: number; onSave: (amount: number) => void }) {
  return (
    <AskButton
      {...words}
      hint={`${fmtShortMoney(max)} left`}
      start={() => typedMoney(max)}
      isValid={(typed) => {
        const amount = parseMoney(typed)
        return amount !== null && amount > 0 && amount <= max
      }}
      onSave={(typed) => onSave(parseMoney(typed)!)}
      slotProps={{
        htmlInput: { inputMode: 'decimal' },
        input: {
          startAdornment: (
            <Box component="span" sx={{ mr: 0.5, color: 'text.secondary' }}>
              $
            </Box>
          ),
        },
      }}
    />
  )
}
