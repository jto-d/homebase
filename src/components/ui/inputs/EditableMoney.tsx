'use client'

import { useCallback, useState } from 'react'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import { motion, radius, shadow } from '@/lib/tokens'
import { fmtDollars, fmtMoney } from '@/lib/format'
import { roundCents } from '@/lib/budget'
import { COARSE, focusOutline, HOVER, TOUCH_SIZE } from '@/lib/sx'

interface EditableMoneyProps {
  value: number
  onChange: (v: number) => void
  label?: string
  muted?: boolean
  precise?: boolean
  color?: string
  size?: number
  weight?: number
}

export function EditableMoney({ value, onChange, label, muted, precise, color, size = 14, weight = 500 }: EditableMoneyProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [byKeyboard, setByKeyboard] = useState(false)

  const commit = useCallback(() => {
    const cleaned = draft.replace(/[^0-9.]/g, '')
    const n = cleaned === '' ? 0 : Math.max(0, roundCents(parseFloat(cleaned)))
    setEditing(false)
    if (!Number.isNaN(n) && n !== value) onChange(n)
  }, [draft, value, onChange])

  if (editing) {
    return (
      <Box
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          height: 28,
          [COARSE]: { height: TOUCH_SIZE },
          border: '1px solid',
          borderColor: 'primary.main',
          borderRadius: radius.inner,
          px: 1,
          bgcolor: 'background.paper',
          boxShadow: shadow.focusRing,
        }}
      >
        <Box component="span" sx={{ color: 'text.tertiary', fontSize: size, fontWeight: weight }}>$</Box>
        <TextField
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== 'Escape') return
            e.preventDefault()
            setByKeyboard(true)
            if (e.key === 'Enter') commit()
            else setEditing(false)
          }}
          variant="standard"
          autoFocus
          slotProps={{
            htmlInput: { 'aria-label': label },
            input: {
              disableUnderline: true,
              sx: {
                fontSize: size,
                fontWeight: weight,
                fontVariantNumeric: 'tabular-nums',
                p: 0,
                width: `${Math.max(draft.length, 3) + 1}ch`,
                [COARSE]: { fontSize: 'max(1em, 16px)' },
                textAlign: 'right',
              },
            },
          }}
          sx={{ ml: 0.25 }}
        />
      </Box>
    )
  }

  const shown = value === 0 && muted ? '—' : precise ? fmtMoney(value) : fmtDollars(value)

  return (
    <Box
      component="button"
      aria-label={label && `${label}, ${shown}`}
      autoFocus={byKeyboard}
      onClick={() => {
        setDraft(value ? String(value) : '')
        setByKeyboard(false)
        setEditing(true)
      }}
      title="Click to edit"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        height: 28,
        [COARSE]: { height: TOUCH_SIZE },
        minWidth: 64,
        px: 1,
        cursor: 'text',
        border: '1px solid transparent',
        borderRadius: radius.inner,
        bgcolor: 'transparent',
        fontFamily: 'inherit',
        fontVariantNumeric: 'tabular-nums',
        fontSize: size,
        fontWeight: weight,
        color: color || (muted && value === 0 ? 'text.disabled' : 'text.primary'),
        [HOVER]: { '&:hover': { bgcolor: 'hover.row', borderColor: 'divider' } },
        ...focusOutline,
        transition: `background-color ${motion.fast}`,
      }}
    >
      {shown}
    </Box>
  )
}
