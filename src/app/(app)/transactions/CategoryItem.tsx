import MenuItem from '@mui/material/MenuItem'
import type { MenuItemProps } from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { PATH_SEPARATOR } from '@/lib/budget'
import { leafName } from '../briefing/digest'

export function CategoryItem({ path, ...rest }: { path: string } & Omit<MenuItemProps, 'children' | 'sx'>) {
  return (
    <MenuItem {...rest} sx={{ justifyContent: 'space-between', gap: 3, whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
      {leafName(path)}
      <Typography variant="label" component="span" sx={{ flex: 'none', color: 'text.secondary' }}>
        {path.split(PATH_SEPARATOR)[0]}
      </Typography>
    </MenuItem>
  )
}
