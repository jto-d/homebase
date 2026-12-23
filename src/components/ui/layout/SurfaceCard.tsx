import Box from '@mui/material/Box'
import type { LayoutSx } from '@/lib/sx'
import { radius, shadow } from '@/lib/tokens'

/** White, softly-shadowed rounded panel — the base surface for cards and panels. */
export function SurfaceCard({ children, sx }: { children: React.ReactNode; sx?: LayoutSx }) {
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: radius.card,
        boxShadow: shadow.raised,
        overflow: 'hidden',
        ...sx,
      }}
    >
      {children}
    </Box>
  )
}
