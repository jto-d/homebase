import Box from '@mui/material/Box'
import type { LayoutSx } from '@/lib/sx'
import { radius } from '@/lib/tokens'

interface DotProps {
  size?: number
  /** Any CSS color or theme color token (e.g. `'primary.main'`). */
  color?: string
  sx?: LayoutSx
}

/** A small colored swatch — legend marker, status indicator. */
export function Dot({ size = 9, color = 'currentColor', sx }: DotProps) {
  return (
    <Box
      sx={{ width: size, height: size, borderRadius: radius.pill, bgcolor: color, flexShrink: 0, ...sx }}
    />
  )
}
