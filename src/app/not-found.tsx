import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { Stack } from '@/components/ui'

export default function NotFound() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Stack align="center" gap={2}>
        <Typography variant="pageTitle" component="h1">
          This page doesn’t exist
        </Typography>
        <Button variant="outlined" href="/briefing">
          Go to Briefing
        </Button>
      </Stack>
    </Box>
  )
}
