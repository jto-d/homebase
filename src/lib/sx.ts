import type { Breakpoint, SxProps, Theme } from '@mui/material/styles'

export const truncate = {
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
} satisfies SxProps<Theme>

export const tabularNums = {
  fontVariantNumeric: 'tabular-nums',
} satisfies SxProps<Theme>

/** The `sx` keys a shared component accepts from its caller: where it sits, not how it looks. */
export const layoutKeys = [
  'm', 'mx', 'my', 'mt', 'mr', 'mb', 'ml',
  'width', 'minWidth', 'maxWidth',
  'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'justifySelf', 'order',
  'gridColumn', 'gridRow', 'gridArea',
] as const

type Size = string | number

export type LayoutSx = Partial<Record<(typeof layoutKeys)[number], Size | Partial<Record<Breakpoint, Size>>>>
