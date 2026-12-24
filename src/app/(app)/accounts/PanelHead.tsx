import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import CloseIcon from '@mui/icons-material/Close'
import { Row, Stack } from '@/components/ui'
import { tabularNums } from '@/lib/sx'
import { icon } from '@/lib/tokens'

export function PanelHead({
  label,
  value,
  onClose,
  children,
}: {
  label: string
  value: React.ReactNode
  onClose?: () => void
  children: React.ReactNode
}) {
  return (
    <Stack gap={0.75} sx={{ px: 2.5, py: 2.5 }}>
      <Row justify="between" align="start" gap={1}>
        <Typography
          variant="body"
          component="h2"
          sx={{ m: 0, minWidth: 0, color: onClose ? 'text.primary' : 'text.secondary', overflowWrap: 'anywhere', textWrap: 'pretty' }}
        >
          {label}
        </Typography>
        {onClose && (
          <IconButton aria-label="Close details" onClick={onClose} sx={{ my: -1, mr: -1, color: 'text.secondary' }}>
            <CloseIcon sx={{ fontSize: icon.lg }} />
          </IconButton>
        )}
      </Row>
      <Typography variant="statXl">{value}</Typography>
      <Typography variant="body" sx={{ color: 'text.secondary', ...tabularNums }}>
        {children}
      </Typography>
    </Stack>
  )
}
