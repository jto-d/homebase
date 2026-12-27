import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { tabularNums } from '@/lib/sx'

export function Picture({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box component="figure" aria-label={label} sx={{ m: 0, overflowWrap: 'normal' }}>
      <Box aria-hidden>{children}</Box>
    </Box>
  )
}

export function Caption({ strong = false, children }: { strong?: boolean; children: React.ReactNode }) {
  return (
    <Typography variant="note" component="div" sx={{ color: strong ? 'text.primary' : 'text.secondary', ...tabularNums }}>
      {children}
    </Typography>
  )
}

export function Amount({ children }: { children: React.ReactNode }) {
  return (
    <Typography variant="bodyStrong" component="div" sx={tabularNums}>
      {children}
    </Typography>
  )
}
