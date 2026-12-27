'use client'

import type { CSSProperties } from 'react'
import { createTheme } from '@mui/material/styles'
import { PopTransition } from './PopTransition'
import { COARSE, HOVER, MOVES, press, TOUCH_SIZE } from './sx'
import { motion, palette, radius, shadow, typography, typographyAliases } from './tokens'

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

const timing = (token: string) => ({
  duration: parseInt(token),
  easing: token.slice(token.indexOf(' ') + 1),
})
const opens = (enter: string, exit: string) => ({
  duration: { enter: timing(enter).duration, exit: timing(exit).duration },
  easing: { enter: timing(enter).easing, exit: timing(exit).easing },
})
const menu = opens(motion.menu, motion.exit)
const dialog = opens(motion.enter, motion.exit)
const sheet = opens(motion.sheet, motion.enter)

const popFrom = (scale: number, enter: string) => ({
  [MOVES]: {
    '@starting-style': { scale },
    '&[data-open="true"], [data-open="true"] > &': { transition: `opacity ${enter}, scale ${enter} !important` },
    '&[data-open="false"], [data-open="false"] > &': { scale, transition: `opacity ${motion.exit}, scale ${motion.exit} !important` },
  },
})
const letClicksThrough = { '&:has([data-open="false"])': { pointerEvents: 'none' } } as const

const pressable = {
  transition: ['background-color', 'border-color', 'color', 'transform'].map((p) => `${p} ${motion.fast}`).join(', '),
  ...press,
  '&.Mui-focusVisible': { outline: `2px solid ${palette.primary.main}`, outlineOffset: 2 },
}

const bordered = (['contained', 'outlined'] as const).flatMap((variant) => [
  {
    props: { variant },
    style: {
      fontWeight: 500,
      letterSpacing: '-0.005em',
      lineHeight: 1.4,
      '& .MuiButton-startIcon': { marginLeft: -4, marginRight: 6 },
    },
  },
  { props: { variant, size: 'small' as const }, style: { paddingInline: 10 } },
  { props: { variant, size: 'medium' as const }, style: { minHeight: 32, padding: '5px 12px', [COARSE]: { minHeight: TOUCH_SIZE } } },
])

const busy = '&.MuiButton-loading.Mui-disabled'
const staysFilled = (['primary', 'error'] as const).map((color) => ({
  props: { variant: 'contained' as const, color },
  style: {
    [busy]: { backgroundColor: color === 'primary' ? palette.button.fill : palette[color].main },
    [`${busy} .MuiButton-loadingIndicator`]: { color: palette.primary.contrastText },
  },
}))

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
          wordmark: 'h1', headline: 'h1', pageTitle: 'h1', title: 'div', panelTitle: 'div', paragraph: 'p',
          bodyStrong: 'div', body: 'div', label: 'div', note: 'div',
          statXl: 'div', statLg: 'div',
        },
      },
    },
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiCollapse: { defaultProps: { timeout: dialog.duration, easing: dialog.easing } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { ...pressable, borderRadius: radius.control, [COARSE]: { minHeight: TOUCH_SIZE } } },
      variants: [
        {
          props: { variant: 'subtle' },
          style: {
            color: palette.text.secondary,
            '&:hover': { backgroundColor: 'transparent' },
            [HOVER]: { '&:hover': { backgroundColor: palette.hover.control } },
            '&:active': { backgroundColor: palette.hover.control },
          },
        },
        {
          props: { variant: 'subtle', size: 'small' },
          style: { paddingInline: 10, fontSize: typography.body.fontSize },
        },
        { props: { size: 'small' }, style: { minHeight: 28, paddingBlock: 3, lineHeight: 1.4, [COARSE]: { minHeight: TOUCH_SIZE } } },
        ...bordered,
        {
          props: { variant: 'contained', color: 'primary' },
          style: {
            backgroundColor: palette.button.fill,
            '&:hover': { backgroundColor: palette.button.fill },
            [HOVER]: { '&:hover': { backgroundColor: palette.button.hover } },
            '&:active': { backgroundColor: palette.button.hover },
          },
        },
        ...staysFilled,
        {
          props: { variant: 'outlined' },
          style: {
            backgroundColor: palette.background.glass,
            [`${busy} .MuiButton-loadingIndicator`]: { color: palette.text.secondary },
          },
        },
        {
          props: { variant: 'outlined', color: 'primary' },
          style: {
            color: palette.text.primary,
            borderColor: palette.outline,
            '&:hover': { backgroundColor: palette.background.glass },
            [HOVER]: { '&:hover': { backgroundColor: palette.hover.control } },
            '&:active': { backgroundColor: palette.hover.pressed },
          },
        },
      ],
    },
    MuiIconButton: {
      styleOverrides: { root: { ...pressable, [COARSE]: { minWidth: TOUCH_SIZE, minHeight: TOUCH_SIZE } } },
    },
    MuiMenuItem: {
      styleOverrides: { root: { ...typography.paragraph, [COARSE]: { minHeight: TOUCH_SIZE } } },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
    MuiPopover: {
      defaultProps: { slots: { transition: PopTransition }, transitionDuration: menu.duration },
      styleOverrides: { root: letClicksThrough, paper: popFrom(0.97, motion.menu) },
    },
    MuiMenu: {
      defaultProps: { slots: { transition: PopTransition }, transitionDuration: menu.duration },
      styleOverrides: { paper: { border: `1px solid ${palette.divider}`, boxShadow: shadow.overlay } },
    },
    MuiDrawer: {
      defaultProps: { transitionDuration: sheet.duration, slotProps: { transition: { easing: sheet.easing } } },
    },
    MuiDialog: {
      defaultProps: {
        slots: { transition: PopTransition },
        transitionDuration: dialog.duration,
        slotProps: { backdrop: { sx: { backgroundColor: palette.scrim } } },
      },
      styleOverrides: {
        root: letClicksThrough,
        paper: { ...popFrom(0.98, motion.enter), borderRadius: radius.dialog, maxWidth: '100%', boxShadow: shadow.overlay },
      },
    },
    MuiSkeleton: { styleOverrides: { root: { backgroundColor: palette.background.skeleton } } },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600 },
        label: { letterSpacing: '-0.005em' },
      },
    },
  },
})
