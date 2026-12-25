import IconButton from '@mui/material/IconButton'
import SidebarIcon from '@mui/icons-material/ViewSidebarOutlined'
import { HOVER } from '@/lib/sx'
import { icon, radius } from '@/lib/tokens'
import { useSidebar } from './SidebarContext'

export function SidebarToggle({ id, hoverColor }: { id?: string; hoverColor: string }) {
  const { open, toggle } = useSidebar()
  const label = open ? 'Hide sidebar' : 'Show sidebar'
  return (
    <IconButton
      id={id}
      aria-label={label}
      aria-keyshortcuts="["
      title={`${label}  [`}
      onClick={toggle}
      sx={{
        width: 28,
        height: 28,
        flex: 'none',
        borderRadius: radius.inner,
        color: 'sidebar.text',
        '&:hover': { bgcolor: 'transparent' },
        [HOVER]: { '&:hover': { bgcolor: hoverColor } },
      }}
    >
      <SidebarIcon sx={{ fontSize: icon.md, transform: 'scaleX(-1)' }} />
    </IconButton>
  )
}
