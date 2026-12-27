import Box from '@mui/material/Box'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import { PANEL_WIDTH } from '@/lib/sx'

export function PanelLayout({
  label,
  panel,
  above = false,
  onKeyDown,
  children,
}: {
  label: string
  panel: React.ReactNode
  above?: boolean
  onKeyDown?: (e: React.KeyboardEvent<HTMLElement>) => void
  children: React.ReactNode
}) {
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const hasPanel = panel != null && (!isPhone || above)
  return (
    <Box
      onKeyDown={onKeyDown}
      sx={{
        flex: 1,
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: hasPanel ? `minmax(0, 1fr) ${PANEL_WIDTH}px` : 'minmax(0, 1fr)' },
        alignContent: { xs: 'start', md: 'stretch' },
      }}
    >
      <Box sx={{ '--panel-half': hasPanel ? `${PANEL_WIDTH / 2}px` : '0px', minWidth: 0, pb: 8 }}>{children}</Box>
      {hasPanel && (
        <Box
          component="aside"
          aria-label={label}
          sx={{
            order: { xs: -1, md: 0 },
            minWidth: 0,
            borderLeft: { md: '1px solid' },
            borderBottom: { xs: '1px solid', md: 0 },
            borderColor: { xs: 'divider', md: 'divider' },
          }}
        >
          <Box sx={{ position: { md: 'sticky' }, top: 'var(--page-bar)', maxHeight: { md: 'calc(100dvh - 16px - var(--page-bar))' }, overflowY: { md: 'auto' } }}>
            {panel}
          </Box>
        </Box>
      )}
    </Box>
  )
}
