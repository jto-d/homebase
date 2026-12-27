'use client'

import { useEffect, useState } from 'react'
import { usePlaidLink, type PlaidAccount } from 'react-plaid-link'
import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { AppDialog, Row } from '@/components/ui'
import { memberLabel } from '@/lib/members'
import { inputText } from '@/lib/sx'
import { space } from '@/lib/tokens'
import type { Member } from '@/components/MemberAvatar'

const JOINT = '__joint__'

interface LinkBankDialogProps {
  open: boolean
  onClose: () => void
  members: Member[]
  meId: string
  title?: string
  subtitle?: string
  createLinkToken: () => Promise<string | null>
  onLinked: (input: {
    publicToken: string
    institutionName: string
    accounts: PlaidAccount[]
    ownerId: string | null
  }) => Promise<boolean>
}

export function LinkBankDialog({
  open,
  onClose,
  members,
  meId,
  title = 'Link a bank',
  subtitle = 'Its charges will show as paid by whoever you pick here.',
  createLinkToken,
  onLinked,
}: LinkBankDialogProps) {
  const [owner, setOwner] = useState(meId)
  const [linkToken, setLinkToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { open: openLink, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: async (publicToken, metadata) => {
      if (!publicToken) return
      const ok = await onLinked({
        publicToken,
        institutionName: metadata.institution?.name ?? 'Bank',
        accounts: metadata.accounts,
        ownerId: owner === JOINT ? null : owner,
      })
      setLinkToken(null)
      if (ok) onClose()
    },
    onExit: () => setLinkToken(null),
  })

  useEffect(() => {
    if (linkToken && ready) openLink()
  }, [linkToken, ready, openLink])

  async function handleConnect() {
    setLoading(true)
    setError(null)
    const token = await createLinkToken()
    setLoading(false)
    if (!token) {
      setError('Couldn’t open Plaid. Try again.')
      return
    }
    setLinkToken(token)
  }

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      onExited={() => setError(null)}
      title={title}
      subtitle={subtitle}
      width={420}
    >
      <Stack spacing={2} sx={{ px: space.dialogInset, pt: 0.5, pb: space.dialogInset }}>
        <TextField label="Belongs to" size="small" select value={owner} onChange={(e) => setOwner(e.target.value)} sx={inputText}>
          {members.map((m) => (
            <MenuItem key={m.id} value={m.id}>
              {memberLabel(m)}
            </MenuItem>
          ))}
          <MenuItem value={JOINT}>Joint account</MenuItem>
        </TextField>
        {error && (
          <Typography variant="body" role="alert" sx={{ color: 'error.main' }}>
            {error}
          </Typography>
        )}
        <Row justify="end" gap={1}>
          <Button variant="subtle" size="small" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="contained" size="small"
            onClick={handleConnect}
            loading={loading || linkToken != null}
          >
            Continue to Plaid
          </Button>
        </Row>
      </Stack>
    </AppDialog>
  )
}
