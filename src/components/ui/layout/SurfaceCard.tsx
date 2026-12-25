import Box from '@mui/material/Box'
import type { LayoutSx } from '@/lib/sx'
import { radius } from '@/lib/tokens'

export function SurfaceCard({ children, sx }: { children: React.ReactNode; sx?: LayoutSx }) {
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: radius.card,
        overflow: 'hidden',
        ...sx,
      }}
    >
      {children}
    </Box>
  )
}
