import Alert from '@mui/material/Alert'
import Typography from '@mui/material/Typography'
import { Stack } from '@/components/ui'
import { whenRan } from '@/lib/format'
import { BankSignIn } from './BankSignIn'
import { useHousehold } from './HouseholdContext'

export function BankStatus() {
  const { banks, syncing } = useHousehold()
  if (banks.length === 0) return null

  const failing = banks.filter((b) => b.syncError)
  const [oldest] = banks.flatMap((b) => (b.syncError || !b.lastSyncedAt ? [] : [b.lastSyncedAt])).sort()

  return (
    <Stack gap={1}>
      {(syncing || oldest) && (
        <Typography variant="body" sx={{ color: 'text.secondary' }}>
          {syncing ? 'Updating from your banks…' : `Banks updated ${whenRan(oldest!)}.`}
        </Typography>
      )}
      {failing.map((b) => (
        <Alert key={b.id} severity="warning" action={b.needsSignIn && <BankSignIn bank={b} />}>
          {b.institutionName} isn’t updating.
          {b.lastSyncedAt && ` Last updated ${whenRan(b.lastSyncedAt)}.`} {b.syncError}
        </Alert>
      ))}
    </Stack>
  )
}
