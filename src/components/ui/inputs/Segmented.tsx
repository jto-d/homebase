'use client'

import Box from '@mui/material/Box'
import { COARSE, focusOutline, HOVER, press, TOUCH_SIZE } from '@/lib/sx'
import { motion, radius, shadow, space } from '@/lib/tokens'

interface SegmentedOption {
  value: string
  label: string
}

interface SegmentedProps {
  value: string
  onChange: (v: string) => void
  options: SegmentedOption[]
  fullWidth?: boolean
}

export function Segmented({ value, onChange, options, fullWidth }: SegmentedProps) {
  return (
    <Box
      sx={{
        display: fullWidth ? 'flex' : 'inline-flex',
        p: space.trackInset,
        gap: 0.25,
        bgcolor: 'background.control',
        borderRadius: radius.control,
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      {options.map((o) => {
        const active = o.value === value
        return (
          <Box
            key={o.value}
            component="button"
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flex: fullWidth ? 1 : 'none',
              gap: 0.75,
              height: 24,
              [COARSE]: { height: TOUCH_SIZE },
              px: 1.25,
              border: 'none',
              cursor: 'pointer',
              borderRadius: radius.inner,
              typography: 'body',
              fontFamily: 'inherit',
              fontWeight: 600,
              bgcolor: active ? 'background.paper' : 'transparent',
              color: active ? 'text.primary' : 'text.secondary',
              boxShadow: active ? shadow.raised : 'none',
              transition: ['background-color', 'color', 'box-shadow', 'transform'].map((p) => `${p} ${motion.fast}`).join(', '),
              ...press,
              [HOVER]: { '&:hover': { color: 'text.primary' } },
              '&:focus-visible': { ...focusOutline['&:focus-visible'], outlineOffset: '-2px' },
            }}
          >
            {o.label}
          </Box>
        )
      })}
    </Box>
  )
}
