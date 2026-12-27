'use client'

import Box from '@mui/material/Box'
import Drawer from '@mui/material/Drawer'
import { radius } from '@/lib/tokens'
import { useHeld } from '@/lib/useHeld'

export function DetailsSheet({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactElement | null }) {
  const [details, forget] = useHeld(children)
  return (
    <Drawer
      anchor="bottom"
      open={children != null}
      onClose={onClose}
      sx={{ pointerEvents: children == null ? 'none' : undefined }}
      slotProps={{
        transition: { onExited: forget },
        paper: {
          'aria-label': label,
          sx: { maxHeight: '88dvh', borderTopLeftRadius: radius.dialog, borderTopRightRadius: radius.dialog },
        },
      }}
    >
      {details}
      <Box sx={{ flex: 'none', height: 'env(safe-area-inset-bottom)' }} />
    </Drawer>
  )
}
