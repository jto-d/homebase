import Box from '@mui/material/Box'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import { radius, shadow } from '@/lib/tokens'

export function PanelLayout({
  label,
  panel,
  onKeyDown,
  children,
}: {
  label: string
  panel: React.ReactNode
  onKeyDown?: (e: React.KeyboardEvent<HTMLElement>) => void
  children: React.ReactNode
}) {
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  return (
    <Box
      onKeyDown={onKeyDown}
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 336px' },
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: radius.card,
        boxShadow: shadow.raised,
        overflow: 'clip',
      }}
    >
      {children}
      {!isPhone && (
        <Box component="aside" aria-label={label} sx={{ minWidth: 0, borderLeft: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ position: 'sticky', top: 60, maxHeight: 'calc(100dvh - 60px)', overflowY: 'auto' }}>{panel}</Box>
        </Box>
      )}
    </Box>
  )
}
