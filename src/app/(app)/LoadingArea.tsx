import Box from '@mui/material/Box'
import { motion } from '@/lib/tokens'

const WAIT = '150ms'

export function LoadingArea({ loading, children }: { loading: boolean; children: React.ReactNode }) {
  return (
    <Box
      inert={loading}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        opacity: loading ? 0.5 : 1,
        transition: loading ? `opacity ${motion.fast} ${WAIT}` : 'none',
      }}
    >
      {children}
    </Box>
  )
}
