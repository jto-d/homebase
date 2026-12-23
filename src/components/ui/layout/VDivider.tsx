import Box from '@mui/material/Box'
import type { LayoutSx } from '@/lib/sx'

export function VDivider({ sx }: { sx?: LayoutSx }) {
  return <Box sx={{ width: '1px', alignSelf: 'stretch', bgcolor: 'divider', ...sx }} />
}
