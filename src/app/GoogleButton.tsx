'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'

export function GoogleButton({ callbackUrl, before }: { callbackUrl: string; before?: () => Promise<void> }) {
  const [state, setState] = useState<'idle' | 'leaving' | 'failed'>('idle')

  async function handleClick() {
    setState('leaving')
    try {
      await before?.()
      await signIn('google', { callbackUrl })
    } catch {
      setState('failed')
    }
  }

  return (
    <>
      <Button variant="contained" size="large" fullWidth loading={state === 'leaving'} onClick={handleClick}>
        Continue with Google
      </Button>
      {state === 'failed' && (
        <Typography variant="body" role="alert" sx={{ color: 'error.main' }}>
          Couldn’t reach Google. Try again.
        </Typography>
      )}
    </>
  )
}
