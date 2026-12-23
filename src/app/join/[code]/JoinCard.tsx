'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn, useSession } from 'next-auth/react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { SurfaceCard } from '@/components/ui'
import { joinHousehold, stashInviteCode } from './actions'

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <Box
      sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: 'background.default', p: 2 }}
    >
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
  /** Null when the code matches no invite. */
  preview: { inviterName: string; householdFull: boolean } | null
  signedIn: boolean
}) {
  const router = useRouter()
  const { update } = useSession()
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState<string | null>(null)

  if (!preview) {
    return (
      <Frame>
        <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
          This invite link isn&apos;t valid. Ask your partner to send a new one.
        </Typography>
      </Frame>
    )
  }

  const { inviterName, householdFull } = preview

  // Joining fills the household and refreshes this page before the redirect lands.
  if (householdFull && !joining) {
    return (
      <Frame>
        <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
          {inviterName}&apos;s household is already full. Homebase is built for two people.
        </Typography>
      </Frame>
    )
  }

  async function handleSignIn() {
    // Carry the code through OAuth so a new account is created into this household.
    await stashInviteCode(code)
    await signIn('google', { callbackUrl: `/join/${code}` })
  }

  async function handleJoin() {
    setJoining(true)
    setJoinError(null)
    const result = await joinHousehold({ code })
    if (result.error) {
      setJoinError(result.error)
      setJoining(false)
      return
    }
    // householdId just changed — refresh the JWT before navigating so the gated
    // layout and the shell agree on which household this is.
    await update()
    router.push('/budget')
  }

  return (
    <Frame>
      <Typography variant="paragraph">
        <strong>{inviterName}</strong> invited you to share their Homebase.
      </Typography>
      <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
        You&apos;ll both see the same budgets, transactions, and accounts. This can&apos;t be undone.
      </Typography>

      {joinError && (
        <Alert severity="error" sx={{ width: '100%' }}>
          {joinError}
        </Alert>
      )}

      {signedIn ? (
        <Button variant="contained" size="large" fullWidth onClick={handleJoin} disabled={joining}>
          Join {inviterName}
        </Button>
      ) : (
        <Button variant="contained" size="large" fullWidth onClick={handleSignIn}>
          Continue with Google
        </Button>
      )}
    </Frame>
  )
}
