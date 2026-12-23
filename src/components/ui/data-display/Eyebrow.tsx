'use client'

import Typography from '@mui/material/Typography'
import type { LayoutSx } from '@/lib/sx'

/** Small uppercase section label. */
export function Eyebrow({
  children,
  color = 'text.tertiary',
  sx,
}: {
  children: React.ReactNode
  color?: string
  sx?: LayoutSx
}) {
  return (
    <Typography variant="overline" component="div" sx={{ color, ...sx }}>
      {children}
    </Typography>
  )
}
