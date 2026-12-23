'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { motion, radius } from '@/lib/tokens'
import { leafName, splitWords } from './digest'

/** A word in a sentence that opens a menu to change it. */
function Word({
  text,
  label,
  children,
}: {
  text: string
  label: string
  children: (close: () => void) => React.ReactNode
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const close = () => setAnchor(null)
  return (
    <>
      <Box
        component="button"
        aria-label={`${label}: ${text}. Change`}
        aria-haspopup="menu"
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{
          position: 'relative',
          p: 0,
          border: 0,
          borderRadius: radius.inner,
          bgcolor: 'transparent',
          color: 'primary.main',
          font: 'inherit',
          fontWeight: 600,
          whiteSpace: 'nowrap',
          cursor: 'pointer',
          textDecoration: 'underline dotted',
          textUnderlineOffset: '4px',
          transition: `background-color ${motion.fast}`,
          // Taller to hit than it looks, without changing the line height.
          '&::before': { content: '""', position: 'absolute', inset: '-8px 0' },
          '@media (hover: hover)': { '&:hover': { bgcolor: 'primary.light' } },
        }}
      >
        {text}
      </Box>
      <Menu anchorEl={anchor} open={anchor != null} onClose={close} slotProps={{ paper: { sx: { maxHeight: 360 } } }}>
        {children(close)}
      </Menu>
    </>
  )
}

export function CategoryWord({
  value,
  paths,
  onChange,
}: {
  value: string | null
  paths: readonly string[]
  onChange: (path: string) => void
}) {
  return (
    <Word text={value ? leafName(value) : 'pick a category'} label="Category">
      {(close) =>
        paths.map((path) => (
          <MenuItem
            key={path}
            selected={path === value}
            onClick={() => {
              onChange(path)
              close()
            }}
            sx={{ justifyContent: 'space-between', gap: 3 }}
          >
            {leafName(path)}
            <Typography variant="label" component="span" sx={{ color: 'text.tertiary' }}>
              {path.split(' › ')[0]}
            </Typography>
          </MenuItem>
        ))
      }
    </Word>
  )
}

export function SplitWord({
  value,
  other,
  canSplit,
  onChange,
  onCustom,
}: {
  value: number
  /** Whoever did not pay: "you" or a first name. */
  other: string
  /** False when the other person has no such category to put a share in. */
  canSplit: boolean
  onChange: (percent: number) => void
  onCustom: () => void
}) {
  return (
    <Word text={splitWords(value, other)} label="Split">
      {(close) => [
        ...[0, 50, 100].map((percent) => (
          <MenuItem
            key={percent}
            selected={percent === value}
            disabled={percent > 0 && !canSplit}
            onClick={() => {
              onChange(percent)
              close()
            }}
          >
            {splitWords(percent, other)}
          </MenuItem>
        )),
        <MenuItem
          key="custom"
          disabled={!canSplit}
          onClick={() => {
            onCustom()
            close()
          }}
        >
          another share…
        </MenuItem>,
      ]}
    </Word>
  )
}
