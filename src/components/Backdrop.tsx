'use client'

import Box from '@mui/material/Box'
import GlobalStyles from '@mui/material/GlobalStyles'
import Typography from '@mui/material/Typography'
import { capitalize } from '@/lib/format'
import { HOVER, SOLID } from '@/lib/sx'
import { gradient, motion, radius, shades } from '@/lib/tokens'
import { useStored } from '@/lib/useStored'
import { Row, Stack } from './ui'

const COLORS = ['dusk', 'lagoon', 'dawn', 'meadow', 'silver', 'cobalt', 'rose'] as const
const WITHOUT_FADE = '0 0, auto, auto'

const useColor = () => useStored('homebase.color', COLORS)

export function Backdrop() {
  const [color] = useColor()
  const { strong, soft, faint } = shades[color]
  return (
    <>
      <GlobalStyles styles={{ ':root': { '--shade-strong': strong, '--shade-soft': soft, '--shade-faint': faint } }} />
      <Box
        aria-hidden
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: -1,
          bgcolor: 'background.control',
          backgroundImage: gradient[color],
          backgroundSize: 'max(100%, 1000px) 100%',
          [SOLID]: { backgroundImage: 'none' },
        }}
      />
    </>
  )
}

export function ColorSwitch() {
  const [color, setColor] = useColor()
  return (
    <Row role="radiogroup" aria-label="Color" wrap sx={{ mx: -1.5 }}>
      {COLORS.map((name) => {
        const chosen = name === color
        return (
          <Stack
            key={name}
            component="label"
            gap={1}
            sx={{
              position: 'relative',
              alignItems: 'center',
              width: 56,
              py: 1,
              borderRadius: radius.control,
              transition: `background-color ${motion.fast}`,
              [HOVER]: { '&:hover': { bgcolor: 'hover.row' } },
              '&:has(:focus-visible)': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' },
            }}
          >
            <Box
              component="input"
              type="radio"
              name="color"
              value={name}
              checked={chosen}
              onChange={() => setColor(name)}
              sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', m: 0, opacity: 0, cursor: 'pointer' }}
            />
            <Box
              component="span"
              aria-hidden
              sx={{
                width: 32,
                height: 32,
                borderRadius: radius.pill,
                border: '1px solid',
                borderColor: 'divider',
                backgroundImage: gradient[name],
                backgroundSize: WITHOUT_FADE,
                backgroundOrigin: 'border-box',
                outline: chosen ? '2px solid' : 'none',
                outlineColor: 'primary.main',
                outlineOffset: '2px',
              }}
            />
            <Typography variant="label" sx={{ color: chosen ? 'text.primary' : 'text.secondary' }}>
              {capitalize(name)}
            </Typography>
          </Stack>
        )
      })}
    </Row>
  )
}
