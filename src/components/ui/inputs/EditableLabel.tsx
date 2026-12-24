'use client'

import { useCallback, useState } from 'react'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import { focusOutline, HOVER, truncate } from '@/lib/sx'
import { motion, radius, shadow } from '@/lib/tokens'

interface EditableLabelProps {
  value: string
  onChange: (v: string) => void
  size?: number
  weight?: number
}

export function EditableLabel({ value, onChange, size = 14, weight = 500 }: EditableLabelProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [byKeyboard, setByKeyboard] = useState(false)

  const commit = useCallback(() => {
    const trimmed = draft.trim()
    setEditing(false)
    if (trimmed && trimmed !== value) onChange(trimmed)
  }, [draft, value, onChange])

  if (editing) {
    return (
      <Box
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          height: 28,
          border: '1px solid',
          borderColor: 'primary.main',
          borderRadius: radius.inner,
          px: 0.5,
          bgcolor: 'background.paper',
          boxShadow: shadow.focusRing,
        }}
      >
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
          slotProps={{ input: { disableUnderline: true, sx: { fontSize: size, fontWeight: weight, p: 0, minWidth: 80 } } }}
        />
      </Box>
    )
  }

  return (
    <Box
      component="button"
      autoFocus={byKeyboard}
      onClick={() => {
        setDraft(value)
        setByKeyboard(false)
        setEditing(true)
      }}
      title="Click to rename"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        height: 28,
        maxWidth: '100%',
        px: 0.5,
        cursor: 'text',
        border: '1px solid transparent',
        borderRadius: radius.inner,
        bgcolor: 'transparent',
        fontFamily: 'inherit',
        fontSize: size,
        fontWeight: weight,
        color: 'text.primary',
        textAlign: 'left',
        [HOVER]: { '&:hover': { bgcolor: 'hover.row', borderColor: 'divider' } },
        ...focusOutline,
        transition: `background-color ${motion.fast}`,
      }}
    >
      <Box component="span" sx={truncate}>
        {value}
      </Box>
    </Box>
  )
}
