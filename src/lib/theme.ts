'use client'

import type { CSSProperties } from 'react'
import { createTheme } from '@mui/material/styles'
import { palette, radius, shadow, typography, typographyAliases } from './tokens'

declare module '@mui/material/Button' {
  interface ButtonPropsVariantOverrides {
    subtle: true
  }
}

/** The type styles MUI doesn't ship. `overline` is one of its own. */
type CustomTextVariant = Exclude<keyof typeof typography, 'overline'>

declare module '@mui/material/styles' {
  interface TypographyVariants extends Record<CustomTextVariant, CSSProperties> {}
  interface TypographyVariantsOptions extends Partial<Record<CustomTextVariant, CSSProperties>> {}
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides extends Record<CustomTextVariant, true> {}
}

/** Kept so existing imports resolve. New code uses roles: see DESIGN.md. */
export { brand } from './tokens'

/** Token values come from DESIGN.md through ./tokens. Only MUI wiring belongs here. */
export const theme = createTheme({
  palette,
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
      styleOverrides: { root: { borderRadius: radius.control } },
      variants: [
        {
          props: { variant: 'subtle' },
          style: {
            color: palette.text.secondary,
            '&:hover': { backgroundColor: palette.hover.control },
          },
        },
      ],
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
