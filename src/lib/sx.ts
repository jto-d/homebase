import type { Breakpoint, SxProps, Theme } from '@mui/material/styles'

export const truncate = {
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
} satisfies SxProps<Theme>

export const tabularNums = {
  fontVariantNumeric: 'tabular-nums',
} satisfies SxProps<Theme>

export const focusOutline = {
  '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '4px' },
} satisfies SxProps<Theme>

export const HOVER = '@media (hover: hover)'
export const COARSE = '@media (pointer: coarse)'
export const MOVES = '@media (prefers-reduced-motion: no-preference)'
export const SOLID = '@media (prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)'
export const FITS_BESIDE = '(min-width: 1160px)'
export const TOUCH_SIZE = 44

export const glassBlur = {
  bgcolor: 'background.bar',
  backdropFilter: 'blur(20px) saturate(1.4)',
  [SOLID]: { bgcolor: 'background.paper', backdropFilter: 'none' },
} satisfies SxProps<Theme>

export const press = {
  [MOVES]: { '&:active': { transform: 'scale(0.97)' } },
} satisfies SxProps<Theme>

export const inputText = {
  '& .MuiInputBase-input': { fontSize: 14, [COARSE]: { fontSize: 16 } },
  '& input': { height: 23 },
  '& .MuiInputLabel-root:not(.MuiInputLabel-shrink)': {
    transform: 'translate(14px, 10px) scale(0.875)',
    [COARSE]: { transform: 'translate(14px, 9px) scale(1)' },
  },
  '& .MuiInputBase-input::placeholder': { color: 'text.tertiary', opacity: 1 },
} satisfies SxProps<Theme>

export const layoutKeys = [
  'm', 'mx', 'my', 'mt', 'mr', 'mb', 'ml',
  'width', 'minWidth', 'maxWidth',
  'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'justifySelf', 'order',
  'gridColumn', 'gridRow', 'gridArea',
] as const

type Size = string | number

export type LayoutSx = Partial<Record<(typeof layoutKeys)[number], Size | Partial<Record<Breakpoint, Size>>>>
