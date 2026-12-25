'use client'

import Box from '@mui/material/Box'
import { capitalize } from '@/lib/format'
import { gradient } from '@/lib/tokens'
import { useStored } from '@/lib/useStored'
import { Segmented } from './ui'

const COLORS = ['dusk', 'lagoon'] as const

const useColor = () => useStored('homebase.color', COLORS)

export function Backdrop() {
  const [color] = useColor()
  return (
    <Box
      aria-hidden
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: -1,
        bgcolor: 'background.control',
        backgroundImage: gradient[color],
        '@media (forced-colors: active), (prefers-contrast: more)': { backgroundImage: 'none' },
      }}
    />
  )
}

export function ColorSwitch() {
  const [color, setColor] = useColor()
  return (
    <Segmented
      value={color}
      onChange={(next) => setColor(next === 'lagoon' ? 'lagoon' : 'dusk')}
      options={COLORS.map((value) => ({ value, label: capitalize(value) }))}
    />
  )
}
