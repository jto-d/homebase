'use client'

import type { CSSProperties } from 'react'
import { createTheme } from '@mui/material/styles'
import { COARSE, TOUCH_SIZE } from './sx'
import { palette, radius, shadow, typography, typographyAliases } from './tokens'

declare module '@mui/material/Button' {
  interface ButtonPropsVariantOverrides {
    subtle: true
  }
}

type CustomTextVariant = Exclude<keyof typeof typography, 'overline'>

declare module '@mui/material/styles' {
  interface TypographyVariants extends Record<CustomTextVariant, CSSProperties> {}
  interface TypographyVariantsOptions extends Partial<Record<CustomTextVariant, CSSProperties>> {}
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides extends Record<CustomTextVariant, true> {}
}

export { brand } from './tokens'

export const theme = createTheme({
  palette,
  motion: { reducedMotion: 'system' },
  shape: { borderRadius: parseInt(radius.field) },
  typography: {
    fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif',
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: '-0.01em' },
    ...typographyAliases,
    ...typography,
  },
  components: {
    MuiTypography: {
      defaultProps: {
        variantMapping: {
          h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h4', h5: 'h5', h6: 'h6',
          subtitle1: 'h6', subtitle2: 'h6', body1: 'p', body2: 'p', inherit: 'p',
          wordmark: 'h1', pageTitle: 'h1', title: 'div', panelTitle: 'div', paragraph: 'p',
          bodyStrong: 'div', body: 'div', label: 'div', note: 'div',
          statHero: 'div', statXl: 'div', statLg: 'div',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: radius.control, [COARSE]: { minHeight: TOUCH_SIZE } } },
      variants: [
        {
          props: { variant: 'subtle' },
          style: {
            color: palette.text.secondary,
            '&:hover': { backgroundColor: palette.hover.control },
          },
        },
        {
          props: { variant: 'subtle', size: 'small' },
          style: { padding: '4px 10px', fontSize: typography.body.fontSize },
        },
      ],
    },
    MuiIconButton: {
      styleOverrides: { root: { [COARSE]: { minWidth: TOUCH_SIZE, minHeight: TOUCH_SIZE } } },
    },
    MuiMenuItem: {
      styleOverrides: { root: typography.paragraph },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
    MuiDialog: {
      defaultProps: {
        slotProps: { backdrop: { sx: { backgroundColor: palette.scrim } } },
      },
      styleOverrides: {
        paper: { borderRadius: radius.dialog, maxWidth: '100%', boxShadow: shadow.overlay },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600 },
        label: { letterSpacing: '-0.005em' },
      },
    },
  },
})
