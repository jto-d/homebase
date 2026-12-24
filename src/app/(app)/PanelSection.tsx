import Typography from '@mui/material/Typography'
import { Row, Stack } from '@/components/ui'

export function PanelSection({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Stack component="section" aria-label={title} gap={0.5} sx={{ px: 2.5, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
      <Row justify="between" sx={{ minHeight: 28 }}>
        <Typography variant="label" sx={{ color: 'text.secondary' }}>
          {title}
        </Typography>
        {action}
      </Row>
      {children}
    </Stack>
  )
}
