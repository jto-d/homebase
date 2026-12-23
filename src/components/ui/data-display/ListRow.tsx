import { Flex } from '../layout/Flex'
import type { FlexProps } from '../layout/Flex'
import type { LayoutSx } from '@/lib/sx'
import { motion } from '@/lib/tokens'

interface ListRowProps extends Omit<FlexProps, 'sx'> {
  last?: boolean
  divider?: boolean
  hover?: boolean
  indent?: boolean
  sx?: LayoutSx
}

export function ListRow({
  last = false,
  divider = true,
  hover = false,
  indent = false,
  direction = 'row',
  align = direction === 'column' ? 'stretch' : 'center',
  sx,
  ...rest
}: ListRowProps) {
  return (
    <Flex
      direction={direction}
      align={align}
      sx={{
        px: 2.5,
        ...(indent ? { pl: 5 } : null),
        py: 1.5,
        borderBottom: divider && !last ? '1px solid' : 'none',
        borderColor: 'divider',
        ...(hover
          ? {
              cursor: 'pointer',
              '&:hover': { bgcolor: 'hover.row' },
              transition: `background-color ${motion.fast}`,
            }
          : null),
        ...sx,
      }}
      {...rest}
    />
  )
}
