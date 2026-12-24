import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { MOVES } from '@/lib/sx'
import { icon, motion } from '@/lib/tokens'

export function Chevron({ open }: { open: boolean }) {
  return (
    <ChevronRightIcon
      aria-hidden
      sx={{
        fontSize: icon.md,
        transform: open ? 'rotate(90deg)' : 'none',
        transition: 'none',
        [MOVES]: { transition: `transform ${open ? motion.enter : motion.exit}` },
      }}
    />
  )
}
