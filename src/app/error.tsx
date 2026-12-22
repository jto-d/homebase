'use client'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'

/** A page or layout read that failed. Its message is hidden in production, so this doesn't show one. */
export default function ErrorPage({ unstable_retry }: { error: Error; unstable_retry: () => void }) {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', height: '100vh', p: 3 }}>
      <Alert
        severity="error"
        variant="outlined"
        action={
          <Button color="inherit" size="small" onClick={() => unstable_retry()}>
            Try again
          </Button>
        }
      >
        Something went wrong loading this page.
      </Alert>
    </Box>
  )
}
