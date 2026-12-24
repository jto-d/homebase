'use client'

import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { keyframes } from '@mui/material/styles'
import { motion } from '@/lib/tokens'

const appear = keyframes`from { opacity: 0 }`
const WAIT = '200ms'

export function PageSpinner() {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '60vh', animation: `${appear} ${motion.fast} ${WAIT} backwards` }}>
      <CircularProgress />
    </Box>
  )
}
