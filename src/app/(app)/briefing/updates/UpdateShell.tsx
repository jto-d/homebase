import Typography from '@mui/material/Typography'
import { Stack } from '@/components/ui'
import { tabularNums } from '@/lib/sx'
import { Beside } from '../Beside'

export function UpdateShell({
  children,
  why,
  action,
  picture,
  below,
}: {
  children: React.ReactNode
  why?: string
  action?: React.ReactNode
  picture?: React.ReactNode
  below?: React.ReactNode
}) {
  return (
    <Beside picture={picture} align="center" below={below}>
      <Stack gap={1.5} align="start" sx={{ minWidth: 0, textWrap: 'pretty', ...tabularNums }}>
        <Stack gap={0.75}>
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
      </Stack>
    </Beside>
  )
}
