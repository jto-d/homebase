'use client'

import Box from '@mui/material/Box'
import { COARSE, focusOutline, press, TOUCH_SIZE } from '@/lib/sx'
import { motion, radius, shadow, space } from '@/lib/tokens'

export interface SegmentedOption {
  value: string
  label: string
  icon?: React.ReactNode
}

interface SegmentedProps {
  value: string
  onChange: (v: string) => void
  options: SegmentedOption[]
  size?: 'sm' | 'md'
}

export function Segmented({ value, onChange, options, size = 'md' }: SegmentedProps) {
  const innerH = (size === 'sm' ? 32 : 36) - 8

  return (
    <Box
      sx={{
        display: 'inline-flex',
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
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            title={o.label}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              height: innerH,
              [COARSE]: { height: TOUCH_SIZE },
              px: 1.5,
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
              ...focusOutline,
            }}
          >
            {o.icon}
            {o.label}
          </Box>
        )
      })}
    </Box>
  )
}
