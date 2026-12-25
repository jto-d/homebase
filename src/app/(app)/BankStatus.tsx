import Alert from '@mui/material/Alert'
import Typography from '@mui/material/Typography'
import { Stack } from '@/components/ui'
import { whenRan } from '@/lib/format'
import { BankSignIn } from './BankSignIn'
import { useHousehold } from './HouseholdContext'

export function BankUpdated() {
  const { banks, syncing } = useHousehold()
  const [oldest] = banks.flatMap((b) => (b.syncError || !b.lastSyncedAt ? [] : [b.lastSyncedAt])).sort()
  if (!syncing && !oldest) return null
  return (
    <Typography variant="body" sx={{ color: 'text.secondary' }}>
      {syncing ? 'Updating from your banks…' : `Banks updated ${whenRan(oldest!)}.`}
    </Typography>
  )
}

export function BankAlerts() {
  const { banks } = useHousehold()
  return (
    <Stack gap={1}>
      {banks
        .filter((b) => b.syncError)
        .map((b) => (
          <Alert key={b.id} severity="warning" action={b.needsSignIn && <BankSignIn bank={b} />}>
            {b.institutionName} isn’t updating.
            {b.lastSyncedAt && ` Last updated ${whenRan(b.lastSyncedAt)}.`} {b.syncError}
          </Alert>
        ))}
    </Stack>
  )
}

export function BankStatus() {
  const { banks } = useHousehold()
  if (banks.length === 0) return null
  return (
    <Stack gap={1}>
      <BankUpdated />
      {banks.some((b) => b.syncError) && <BankAlerts />}
    </Stack>
  )
}
