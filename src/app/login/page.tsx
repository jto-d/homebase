import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Backdrop } from '@/components/Backdrop'
import { SurfaceCard } from '@/components/ui'
import { GoogleButton } from '../GoogleButton'

export default function LoginPage() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        p: 2,
      }}
    >
      <Backdrop />
      <SurfaceCard sx={{ width: '100%', maxWidth: 380 }}>
        <Stack spacing={3} sx={{ p: 5, alignItems: 'center', textAlign: 'center' }}>
          <Typography variant="wordmark" sx={{ color: 'primary.main' }}>
            Homebase
          </Typography>
          <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
            A shared budget for two.
          </Typography>
          <GoogleButton callbackUrl="/briefing" />
        </Stack>
      </SurfaceCard>
    </Box>
  )
}
