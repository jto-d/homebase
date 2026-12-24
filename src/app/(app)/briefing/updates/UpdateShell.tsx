import Typography from '@mui/material/Typography'
import { Row, Stack } from '@/components/ui'
import { focusOutline, tabularNums } from '@/lib/sx'

export function UpdateShell({
  children,
  why,
  action,
  evidence,
}: {
  children: React.ReactNode
  why?: string
  action?: React.ReactNode
  evidence?: React.ReactNode
}) {
  return (
    <Stack
      component="article"
      tabIndex={-1}
      gap={0.75}
      sx={{ py: 2.5, borderTop: '1px solid', borderColor: 'divider', ...focusOutline }}
    >
      <Row align="baseline" justify="between" gap={1.5} wrap>
        <Stack gap={0.75} sx={{ flex: '1 1 240px', textWrap: 'pretty', ...tabularNums }}>
          <Typography variant="paragraph" component="div">
            {children}
          </Typography>
          {why && (
            <Typography variant="body" sx={{ color: 'text.secondary' }}>
              {why}
            </Typography>
          )}
        </Stack>
        {action}
      </Row>
      {evidence}
    </Stack>
  )
}
