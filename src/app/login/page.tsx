'use client'

import { signIn } from 'next-auth/react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { SurfaceCard } from '@/components/ui'

export default function LoginPage() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'background.default',
        p: 2,
      }}
    >
      <SurfaceCard sx={{ width: '100%', maxWidth: 380 }}>
        <Stack spacing={3} sx={{ p: 5, alignItems: 'center', textAlign: 'center' }}>
          <Typography variant="wordmark" sx={{ color: 'primary.main' }}>
            Homebase
          </Typography>
          <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
            Shared personal finance for two.
          </Typography>
          <Button
            variant="contained"
            size="large"
            fullWidth
            onClick={() => signIn('google', { callbackUrl: '/briefing' })}
            sx={{ mt: 1 }}
          >
            Continue with Google
          </Button>
        </Stack>
      </SurfaceCard>
    </Box>
  )
}
