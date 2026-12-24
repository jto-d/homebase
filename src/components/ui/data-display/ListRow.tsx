import { Flex } from '../layout/Flex'
import type { FlexProps } from '../layout/Flex'
import { HOVER, type LayoutSx } from '@/lib/sx'

interface ListRowProps extends Omit<FlexProps, 'sx' | 'direction'> {
  last?: boolean
  divider?: boolean
  hover?: boolean
  sx?: LayoutSx
}

export function ListRow({
  last = false,
  divider = true,
  hover = false,
  align = 'center',
  sx,
  ...rest
}: ListRowProps) {
  return (
    <Flex
      align={align}
      sx={{
        px: 2.5,
        py: 1.5,
        borderBottom: divider && !last ? '1px solid' : 'none',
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
