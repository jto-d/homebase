'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Backdrop } from '@/components/Backdrop'
import { SurfaceCard } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { GoogleButton } from '../../GoogleButton'
import { joinHousehold, stashInviteCode } from './actions'

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <Box
      sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2 }}
    >
      <Backdrop />
      <SurfaceCard sx={{ width: '100%', maxWidth: 420 }}>
        <Stack spacing={3} sx={{ p: 5, alignItems: 'center', textAlign: 'center' }}>
          <Typography variant="wordmark" sx={{ color: 'primary.main' }}>
            Homebase
          </Typography>
          {children}
        </Stack>
      </SurfaceCard>
    </Box>
  )
}

export function JoinCard({
  code,
  preview,
  signedIn,
}: {
  code: string
  preview: { inviterName: string; householdFull: boolean } | null
  signedIn: boolean
}) {
  const router = useRouter()
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState<string | null>(null)

  if (!preview) {
    return (
      <Frame>
        <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
          This invite link isn’t valid. Ask your partner to send a new one.
        </Typography>
        <Button variant="outlined" href="/briefing">
          Go to Homebase
        </Button>
      </Frame>
    )
  }

  const { inviterName, householdFull } = preview

  if (householdFull && !joining) {
    return (
      <Frame>
        <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
          {inviterName}’s household is already full. Homebase is built for two people.
        </Typography>
        <Button variant="outlined" href="/briefing">
          Go to Homebase
        </Button>
      </Frame>
    )
  }

  async function handleJoin() {
    setJoining(true)
    setJoinError(null)
    const result = await attempt(joinHousehold({ code }))
    if (result.error) {
      setJoinError(result.error)
      setJoining(false)
      return
    }
    router.push('/briefing')
  }

  return (
    <Frame>
      <Typography variant="paragraph">
        <strong>{inviterName}</strong> invited you to share their Homebase.
      </Typography>
      <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
        You’ll both see the same budgets, transactions and accounts. This can’t be undone.
      </Typography>

      {joinError && (
        <Alert severity="error" sx={{ width: '100%' }}>
          {joinError}
        </Alert>
      )}

      {signedIn ? (
        <Button variant="contained" size="large" fullWidth onClick={handleJoin} loading={joining}>
          Join {inviterName}
        </Button>
      ) : (
        <GoogleButton callbackUrl={`/join/${code}`} before={() => stashInviteCode(code)} />
      )}
    </Frame>
  )
}
