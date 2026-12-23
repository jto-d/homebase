'use client'

import Box from '@mui/material/Box'
import type { BoxProps } from '@mui/material/Box'

type Align = 'start' | 'center' | 'end' | 'stretch' | 'baseline'
type Justify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly' | 'stretch'

const ALIGN: Record<Align, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
  baseline: 'baseline',
}

const JUSTIFY: Record<Justify, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
  around: 'space-around',
  evenly: 'space-evenly',
  stretch: 'stretch',
}

export interface FlexProps extends BoxProps {
  direction?: 'row' | 'column'
  align?: Align
  justify?: Justify
  gap?: number | string
  wrap?: boolean
  inline?: boolean
  min0?: boolean
}

export function Flex({
  direction = 'row',
  align,
  justify,
  gap,
  wrap,
  inline,
  min0,
  sx,
  ...rest
}: FlexProps) {
  return (
    <Box
      sx={[
        {
          display: inline ? 'inline-flex' : 'flex',
          flexDirection: direction,
          ...(align ? { alignItems: ALIGN[align] } : null),
          ...(justify ? { justifyContent: JUSTIFY[justify] } : null),
          ...(gap != null ? { gap } : null),
          ...(wrap ? { flexWrap: 'wrap' } : null),
          ...(min0 ? { minWidth: 0 } : null),
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
      {...rest}
    />
  )
}

export function Row({ align = 'center', ...rest }: FlexProps) {
  return <Flex direction="row" align={align} {...rest} />
}

export function Stack(props: FlexProps) {
  return <Flex direction="column" {...props} />
}
