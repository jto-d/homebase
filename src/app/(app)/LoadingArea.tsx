import Box from '@mui/material/Box'
import { motion } from '@/lib/tokens'

/** Dims data for the previous selection, and blocks edits to it, while the next one loads. */
export function LoadingArea({ loading, children }: { loading: boolean; children: React.ReactNode }) {
  return (
    <Box inert={loading} sx={{ display: 'flex', flexDirection: 'column', gap: 3, opacity: loading ? 0.5 : 1, transition: `opacity ${motion.fast}` }}>
      {children}
    </Box>
  )
}
