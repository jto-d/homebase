import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { LayoutSx } from '@/lib/sx'
import { Eyebrow } from './Eyebrow'

const VARIANT = { lg: 'statLg', xl: 'statXl' } as const

interface StatProps {
  label: React.ReactNode
  value: React.ReactNode
  size?: 'lg' | 'xl'
  sx?: LayoutSx
}

export function Stat({ label, value, size = 'lg', sx }: StatProps) {
  return (
    <Box sx={{ minWidth: 0, ...sx }}>
      <Eyebrow color="text.secondary" sx={{ mb: 0.75 }}>
        {label}
      </Eyebrow>
      <Typography variant={VARIANT[size]} sx={{ color: 'text.primary' }}>
        {value}
      </Typography>
    </Box>
  )
}
