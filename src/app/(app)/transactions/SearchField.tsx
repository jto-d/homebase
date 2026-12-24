'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import CloseIcon from '@mui/icons-material/Close'
import SearchIcon from '@mui/icons-material/SearchOutlined'
import { COARSE, inputText, TOUCH_SIZE } from '@/lib/sx'
import { icon } from '@/lib/tokens'

const TYPING_PAUSE = 300

export function SearchField({ value, onSearch }: { value: string; onSearch: (q: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const text = draft ?? value
  const input = useRef<HTMLInputElement>(null)

  function search(q: string) {
    setDraft(null)
    if (q !== value) onSearch(q)
  }
  function clear() {
    search('')
    input.current?.focus()
  }
  const searchDraft = useEffectEvent(search)
  useEffect(() => {
    if (draft == null) return
    const timer = setTimeout(() => searchDraft(draft), TYPING_PAUSE)
    return () => clearTimeout(timer)
  }, [draft])

  return (
    <TextField
      fullWidth
      size="small"
      type="search"
      placeholder="Search every month"
      value={text}
      inputRef={input}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') search('')
        if (e.key === 'Enter') search(text)
      }}
      slotProps={{
        htmlInput: { 'aria-label': 'Search every month by merchant, note, category or amount', maxLength: 100 },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon sx={{ fontSize: icon.lg }} />
            </InputAdornment>
          ),
          endAdornment: text && (
            <InputAdornment position="end">
              <IconButton size="small" edge="end" aria-label="Clear search" onClick={clear}>
                <CloseIcon sx={{ fontSize: icon.md }} />
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
      sx={{
        ...inputText,
        '& .MuiOutlinedInput-root': { bgcolor: 'background.paper', minHeight: 40, [COARSE]: { minHeight: TOUCH_SIZE } },
        '& input::-webkit-search-cancel-button': { display: 'none' },
      }}
    />
  )
}
