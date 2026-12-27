import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'
import type { typography } from '@/lib/tokens'

type TextBone = { type?: keyof typeof typography; width: number | string; block?: false; round?: false; height?: never }
type ShapeBone = { width?: number | string; height: number; type?: never } & ({ block: true; round?: false } | { round: true; block?: false })

export function Bone({ type = 'body', width, height, round }: TextBone | ShapeBone) {
  if (height != null) return <Skeleton variant={round ? 'circular' : 'rounded'} width={width} height={height} sx={{ flex: 'none' }} />
  return (
    <Typography variant={type} component="div" sx={{ width, maxWidth: '100%' }}>
      <Skeleton />
    </Typography>
  )
}
