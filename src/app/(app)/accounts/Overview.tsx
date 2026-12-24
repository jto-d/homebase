import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { Dot, Row } from '@/components/ui'
import { capitalize, fmtNet, whenRan } from '@/lib/format'
import { truncate } from '@/lib/sx'
import type { Account } from '@/server/accounts'
import { useHousehold } from '../HouseholdContext'
import { PanelSection } from '../PanelSection'
import { groupByKind, groupByOwner, totalOf } from './accounts'
import { Bars } from './Bars'
import { PanelHead } from './PanelHead'

export function NetWorth({ accounts }: { accounts: Account[] }) {
  const owed = -totalOf(accounts.filter((a) => a.balance < 0))
  return (
    <>
      <PanelHead label="Net worth" value={fmtNet(totalOf(accounts))}>
        {owed > 0 ? `After ${fmtNet(owed)} you owe` : 'Nothing owed'}
      </PanelHead>
      <PanelSection title="What it’s made of">
        <Bars rows={groupByKind(accounts).map((g) => ({ label: g.kind === 'credit' ? 'Cards' : g.label, value: totalOf(g.items) }))} />
      </PanelSection>
    </>
  )
}

export function Owners({ accounts }: { accounts: Account[] }) {
  const { me, members } = useHousehold()
  const owners = groupByOwner(accounts, members, me.id)
  if (owners.length < 2) return null
  return (
    <PanelSection title="Whose it is">
      <Bars rows={owners.map((o) => ({ label: o.label, value: totalOf(o.items) }))} />
    </PanelSection>
  )
}

export function Banks() {
  const { banks, syncing } = useHousehold()
  if (banks.length === 0) return null
  return (
    <PanelSection
      title="Banks"
      action={
        syncing && (
          <Typography variant="label" sx={{ color: 'text.secondary' }}>
            Updating…
          </Typography>
        )
      }
    >
      {banks.map((b) => (
        <Row key={b.id} justify="between" gap={2} sx={{ minHeight: 28, typography: 'body' }}>
          <Box component="span" title={b.institutionName ?? undefined} sx={truncate}>
            {b.institutionName}
          </Box>
          <Row gap={0.75} sx={{ flex: 'none', color: 'text.secondary' }}>
            {b.syncError && <Dot size={6} color="chart.warning" />}
            {b.lastSyncedAt ? capitalize(whenRan(b.lastSyncedAt)) : 'Not updated yet'}
          </Row>
        </Row>
      ))}
    </PanelSection>
  )
}
