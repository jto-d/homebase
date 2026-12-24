'use client'

import Fade, { type FadeProps } from '@mui/material/Fade'

export function PopTransition({ in: open, ...rest }: FadeProps) {
  const state = { 'data-open': open }
  return <Fade in={open} disablePrefersReducedMotion {...rest} {...state} />
}
