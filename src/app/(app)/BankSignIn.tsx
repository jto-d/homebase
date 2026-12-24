'use client'

import { useEffect, useState } from 'react'
import { usePlaidLink } from 'react-plaid-link'
import Button from '@mui/material/Button'
import { attempt } from '@/lib/attempt'
import { clearError, showError } from '@/lib/notify'
import type { Bank } from '@/server/plaid'
import { finishBankSignIn, startBankSignIn } from './actions'

export function BankSignIn({ bank, outlined }: { bank: Bank; outlined?: boolean }) {
  const [token, setToken] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function stop() {
    setToken(null)
    setBusy(false)
  }

  const { open, ready, error: blocked } = usePlaidLink({
    token,
    onSuccess: async () => {
      const { error } = await attempt(finishBankSignIn({ id: bank.id }))
      if (error) showError(error)
      stop()
    },
    onExit: stop,
  })

  useEffect(() => {
    if (token && ready) open()
  }, [token, ready, open])

  async function handleClick() {
    clearError()
    if (blocked) {
      showError('Couldn’t load Plaid. Reload the page and try again.')
      return
    }
    setBusy(true)
    const { data, error } = await attempt(startBankSignIn({ id: bank.id }))
    if (error != null) {
      showError(error)
      setBusy(false)
      return
    }
    setToken(data ?? null)
  }

  return (
    <Button
      color={outlined ? 'primary' : 'inherit'}
      variant={outlined ? 'outlined' : 'text'}
      size="small"
      aria-label={`Sign in again to ${bank.institutionName}`}
      loading={busy}
      onClick={handleClick}
      sx={{ whiteSpace: 'nowrap' }}
    >
      Sign in again
    </Button>
  )
}
