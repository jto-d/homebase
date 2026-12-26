import Button from '@mui/material/Button'
import { UpdateShell } from '@/app/(app)/briefing/updates/UpdateShell'

export function Update({
  children,
  why,
  action,
  onAction,
  picture,
  below,
}: {
  children: React.ReactNode
  why?: string
  action?: string
  onAction?: () => void
  picture?: React.ReactNode
  below?: React.ReactNode
}) {
  return (
    <UpdateShell
      why={why}
      picture={picture}
      below={below}
      action={
        action && (
          <Button variant="outlined" size="small" onClick={onAction} sx={{ flex: 'none' }}>
            {action}
          </Button>
        )
      }
    >
      {children}
    </UpdateShell>
  )
}
