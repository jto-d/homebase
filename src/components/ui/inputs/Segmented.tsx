'use client'

import Box from '@mui/material/Box'
import { motion, radius, shadow, space } from '@/lib/tokens'

export interface SegmentedOption {
  value: string
  label: string
  /** Rendered before the label — a `MemberAvatar`, an icon, anything. */
  icon?: React.ReactNode
}

interface SegmentedProps {
  value: string
  onChange: (v: string) => void
  options: SegmentedOption[]
  size?: 'sm' | 'md'
}

/** Pill toggle. One option is always selected; there is no empty state. */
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
            onClick={() => onChange(o.value)}
            title={o.label}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              height: innerH,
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
              transition: `background-color ${motion.fast}, color ${motion.fast}`,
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
