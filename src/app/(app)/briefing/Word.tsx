'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { PATH_SEPARATOR } from '@/lib/budget'
import { capitalize } from '@/lib/format'
import { COARSE, focusOutline, HOVER } from '@/lib/sx'
import { motion, radius } from '@/lib/tokens'
import { leafName, splitWords } from './digest'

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
          '&::before': { content: '""', position: 'absolute', inset: '-8px 0' },
          [COARSE]: { '&::before': { inset: '-12px 0' } },
          [HOVER]: { '&:hover': { bgcolor: 'primary.light' } },
          '&:active': { bgcolor: 'primary.light' },
          ...focusOutline,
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
    <Word text={value ? leafName(value) : 'Pick a category'} label="Category">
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
            <Typography variant="label" component="span" sx={{ color: 'text.secondary' }}>
              {path.split(PATH_SEPARATOR)[0]}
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
  noSplit,
  onChange,
  onCustom,
}: {
  value: number
  other: string
  noSplit?: string | null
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
            disabled={percent > 0 && !!noSplit}
            onClick={() => {
              onChange(percent)
              close()
            }}
          >
            {capitalize(splitWords(percent, other))}
          </MenuItem>
        )),
        <MenuItem
          key="custom"
          disabled={!!noSplit}
          onClick={() => {
            onCustom()
            close()
          }}
        >
          Custom split…
        </MenuItem>,
        noSplit && (
          <Typography key="why" component="li" variant="label" sx={{ px: 2, py: 0.75, maxWidth: 240, color: 'text.secondary' }}>
            {noSplit}
          </Typography>
        ),
      ]}
    </Word>
  )
}
