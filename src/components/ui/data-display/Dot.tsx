import Box from '@mui/material/Box'
import type { LayoutSx } from '@/lib/sx'
import { radius } from '@/lib/tokens'

interface DotProps {
  size?: number
  color?: string
  sx?: LayoutSx
}

export function Dot({ size = 9, color = 'currentColor', sx }: DotProps) {
  return (
    <Box
      sx={{ width: size, height: size, borderRadius: radius.pill, bgcolor: color, flexShrink: 0, ...sx }}
    />
  )
}
