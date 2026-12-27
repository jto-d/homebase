'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import { COARSE, HOVER, truncate } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import { focusRing } from '../navItems'

export function Name({
  value,
  onChange,
  strong,
  startNaming = false,
  onNaming,
}: {
  value: string
  onChange: (v: string) => void
  strong?: boolean
  startNaming?: boolean
  onNaming?: () => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const [started, setStarted] = useState(false)
  if (startNaming !== started) {
    setStarted(startNaming)
    if (startNaming) setDraft(value)
  }
  const [refocus, setRefocus] = useState(false)
  const type = { typography: 'body', fontFamily: 'inherit', fontWeight: strong ? 600 : 500, color: 'text.primary' }
  const box = { height: 28, mx: -0.75, px: 0.75, border: 0, borderRadius: radius.inner, minWidth: 0, maxWidth: '100%' }

  function save() {
    if (draft?.trim() && draft.trim() !== value) onChange(draft.trim())
    setDraft(null)
  }

  if (draft != null) {
    return (
      <Box
        component="input"
        aria-label="Name"
        autoFocus
        value={draft}
        onFocus={(e: React.FocusEvent<HTMLInputElement>) => {
          e.target.select()
          onNaming?.()
        }}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e: React.KeyboardEvent) => {
          if (e.key !== 'Enter' && e.key !== 'Escape') return
          e.preventDefault()
          setRefocus(true)
          if (e.key === 'Enter') save()
          else setDraft(null)
        }}
        sx={{ ...type, ...box, width: 240, minWidth: 64, fieldSizing: 'content', '@supports (field-sizing: content)': { width: 'auto', maxWidth: 240 }, bgcolor: 'background.paper', outline: '1px solid', outlineColor: 'primary.main', [COARSE]: { fontSize: 'max(1em, 16px)' } }}
      />
    )
  }
  return (
    <Box
      component="button"
      type="button"
      title={value}
      aria-label={`${value}. Rename`}
      autoFocus={refocus}
      onClick={() => {
        setRefocus(false)
        setDraft(value)
      }}
      sx={{ ...type, ...box, ...truncate, bgcolor: 'transparent', textAlign: 'left', cursor: 'text', [HOVER]: { '&:hover': { bgcolor: 'hover.control' } }, '&:active': { bgcolor: 'hover.control' }, ...focusRing }}
    >
      {value}
    </Box>
  )
}
