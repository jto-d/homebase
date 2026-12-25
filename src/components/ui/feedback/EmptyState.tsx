import Typography from '@mui/material/Typography'
import { Stack } from '../layout/Flex'

export function EmptyState({ title, action, children }: { title?: string; action?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Stack align="start" gap={2} sx={{ px: 2.5, py: 5 }}>
      <Stack gap={0.5}>
        {title && (
          <Typography variant="panelTitle" component="h2">
            {title}
          </Typography>
        )}
        {children && (
          <Typography variant="paragraph" sx={{ maxWidth: '60ch', color: 'text.secondary', textWrap: 'pretty' }}>
            {children}
          </Typography>
        )}
      </Stack>
      {action}
    </Stack>
  )
}
