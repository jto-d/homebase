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

export const LIST_WIDTH = 960
export const PANEL_WIDTH = 340
export const LIST_FITS_BESIDE_PANEL = '(min-width: 1576px)'
const EDGE = 20

export const insetStart = (margin = 0) =>
  `max(${EDGE - margin}px, min(50% - ${LIST_WIDTH / 2 + margin}px + var(--panel-half, 0px), 100% - ${LIST_WIDTH + EDGE + margin}px))`
export const insetEnd = (margin = 0) => `max(${EDGE - margin}px, 50% - ${LIST_WIDTH / 2 + margin}px - var(--panel-half, 0px))`

export const listInset = { pl: insetStart(), pr: insetEnd() } satisfies SxProps<Theme>
export const roundedRowInset = { pl: insetStart(8), pr: insetEnd(8) } satisfies SxProps<Theme>
export const abovePanelInset = {
  pl: { xs: 2.5, md: `max(${EDGE}px, min(50% - ${LIST_WIDTH / 2}px, 100% - ${LIST_WIDTH + EDGE + PANEL_WIDTH}px))` },
  pr: { xs: 2.5, md: `max(${EDGE}px, 50% - ${LIST_WIDTH / 2}px, min(100% - ${LIST_WIDTH + EDGE}px, ${PANEL_WIDTH + EDGE}px))` },
} satisfies SxProps<Theme>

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
} satisfies SxProps<Theme>

export const layoutKeys = [
  'm', 'mx', 'my', 'mt', 'mr', 'mb', 'ml',
  'width', 'minWidth', 'maxWidth',
  'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'justifySelf', 'order',
  'gridColumn', 'gridRow', 'gridArea',
] as const

type Size = string | number

export type LayoutSx = Partial<Record<(typeof layoutKeys)[number], Size | Partial<Record<Breakpoint, Size>>>>
