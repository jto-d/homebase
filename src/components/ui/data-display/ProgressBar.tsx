'use client'

import Box from '@mui/material/Box'
import { clamp01 } from '@/lib/format'
import type { LayoutSx } from '@/lib/sx'
import { motion, radius } from '@/lib/tokens'

/** A pill-shaped track + fill bar. `value` is a 0–1 fraction (clamped). `thin` selects the slim height. */
export function ProgressBar({
  value,
  color = 'primary.main',
  thin = false,
  sx,
}: {
  value: number
  color?: string
  thin?: boolean
  sx?: LayoutSx
}) {
  return (
    <Box
      sx={{
        width: '100%',
        height: thin ? 5 : 8,
        borderRadius: radius.pill,
        bgcolor: 'background.control',
        overflow: 'hidden',
        ...sx,
      }}
    >
      <Box
        sx={{
          height: '100%',
          width: `${clamp01(value) * 100}%`,
          bgcolor: color,
          borderRadius: radius.pill,
          transition: `width ${motion.slow}`,
        }}
      />
    </Box>
  )
}
