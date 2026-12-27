import Box from '@mui/material/Box'
import { focusOutline } from '@/lib/sx'

export function Beside({
  picture,
  align = 'start',
  below,
  children,
}: {
  picture?: React.ReactNode
  align?: 'start' | 'center'
  below?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Box
      component="article"
      tabIndex={-1}
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: picture ? 'minmax(0, 1fr) 236px' : 'minmax(0, 1fr)' },
        columnGap: 5,
        rowGap: 2,
        alignItems: align,
        py: 3,
        borderTop: '1px solid',
        borderColor: 'divider',
        overflowWrap: 'anywhere',
        ...focusOutline,
      }}
    >
      {children}
      {picture}
      {below && <Box sx={{ gridColumn: '1 / -1', minWidth: 0 }}>{below}</Box>}
    </Box>
  )
}
