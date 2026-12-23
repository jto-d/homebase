import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { LayoutSx } from '@/lib/sx'
import { Eyebrow } from './Eyebrow'

const VARIANT = { lg: 'statLg', xl: 'statXl', hero: 'statHero' } as const

interface StatProps {
  label: React.ReactNode
  value: React.ReactNode
  sub?: React.ReactNode
  size?: 'lg' | 'xl' | 'hero'
  color?: string
  valueColor?: string
  align?: 'left' | 'right'
  sx?: LayoutSx
}

export function Stat({ label, value, sub, size = 'lg', color, valueColor, align = 'left', sx }: StatProps) {
  return (
    <Box sx={{ minWidth: 0, textAlign: align, ...sx }}>
      <Eyebrow color={color ?? 'text.secondary'} sx={{ mb: 0.75 }}>
        {label}
      </Eyebrow>
      <Typography variant={VARIANT[size]} sx={{ color: valueColor ?? color ?? 'text.primary' }}>
        {value}
      </Typography>
      {sub && (
        <Typography variant="label" sx={{ mt: 0.75, color: 'text.secondary' }}>
          {sub}
        </Typography>
      )}
    </Box>
  )
}
