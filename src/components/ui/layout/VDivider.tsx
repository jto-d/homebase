import Box from '@mui/material/Box'
import type { LayoutSx } from '@/lib/sx'

/** A 1px vertical rule that stretches to its flex parent's height. */
export function VDivider({ sx }: { sx?: LayoutSx }) {
  return <Box sx={{ width: '1px', alignSelf: 'stretch', bgcolor: 'divider', ...sx }} />
}
