import { Flex } from '../layout/Flex'
import type { FlexProps } from '../layout/Flex'
import { HOVER, type LayoutSx, listInset } from '@/lib/sx'

interface ListRowProps extends Omit<FlexProps, 'sx' | 'direction'> {
  last?: boolean
  hover?: boolean
  sx?: LayoutSx
}

export function ListRow({
  last = false,
  hover = false,
  align = 'center',
  sx,
  ...rest
}: ListRowProps) {
  return (
    <Flex
      align={align}
      sx={{
        ...listInset,
        py: 1.5,
        borderBottom: last ? 'none' : '1px solid',
        borderColor: 'divider',
        ...(hover
          ? {
              cursor: 'pointer',
              [HOVER]: { '&:hover': { bgcolor: 'hover.row' } },
              '&:active': { bgcolor: 'hover.control' },
            }
          : null),
        ...sx,
      }}
      {...rest}
    />
  )
}
