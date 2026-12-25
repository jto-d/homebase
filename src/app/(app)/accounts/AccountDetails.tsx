'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { Dot, EditableMoney, Row } from '@/components/ui'
import { fmtDollars, fmtMoney, whenRan, whenUpdated } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import type { BalanceHistory } from '@/lib/netWorth'
import { inputText, tabularNums, truncate } from '@/lib/sx'
import type { Account } from '@/server/accounts'
import { useHousehold } from '../HouseholdContext'
import { PanelSection } from '../PanelSection'
import { PayerAvatar } from '../transactions/PayerAvatar'
import { daysSinceTyped, oldSince, whereHeld } from './accounts'
import { CardSection, type CardEdits, type LinkedCard } from './CardSection'
import { Expander } from './Expander'
import { AccountTrend, type RangeChoice } from './Overview'
import { PanelHead } from './PanelHead'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Row justify="between" gap={2} sx={{ minHeight: 36, typography: 'body' }}>
      <Box component="span" sx={{ flex: 'none', color: 'text.secondary' }}>
        {label}
      </Box>
      {children}
    </Row>
  )
}

export function AccountDetails({
  account,
  card,
  perks,
  onRename,
  onBalance,
  onDelete,
  onClose,
  history,
  range,
  onRange,
  ...cardEdits
}: CardEdits & RangeChoice & {
  account: Account
  card: LinkedCard | undefined
  perks: React.ReactNode
  onRename: (name: string) => void
  onBalance: (amount: number) => void
  onDelete: () => void
  onClose: () => void
  history: BalanceHistory
}) {
  const { me, partner, members, banks } = useHousehold()
  const [name, setName] = useState(account.name)
  const { balance, holdings, kind, typedAt } = account
  const amount = Math.abs(balance)
  const owner = members.find((m) => m.id === account.ownerId)
  const syncedAt = banks.find((b) => b.id === account.bankId)?.lastSyncedAt
  const updated = typedAt ? whenUpdated(typedAt) : syncedAt ? `Updated ${whenRan(syncedAt)}` : 'Not updated yet'
  const isLinkedCard = kind === 'credit' && !typedAt
  const isOld = oldSince(account, banks) != null

  function commitName() {
    const typed = name.trim()
    if (!typed) setName(account.name)
    else if (typed !== account.name) onRename(typed)
  }

  const settings = (
    <PanelSection title="Account">
      {partner && (
        <Field label="Belongs to">
          <Row gap={0.75} sx={{ minWidth: 0 }}>
            <PayerAvatar ownerId={account.ownerId} />
            <Box component="span" sx={truncate}>
              {owner ? (owner.id === me.id ? 'You' : memberLabel(owner)) : 'Joint account'}
            </Box>
          </Row>
        </Field>
      )}
      <Field label="Bank">
        <Box component="span" sx={{ py: 0.5, textAlign: 'end', overflowWrap: 'anywhere', textWrap: 'pretty' }}>
          {account.institutionName ? whereHeld(account) : 'Entered by hand'}
        </Box>
      </Field>
      <TextField
        id="account-details-name"
        label="Name"
        size="small"
        fullWidth
        autoComplete="off"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={commitName}
        onKeyDown={(e) => e.key === 'Enter' && e.target instanceof HTMLElement && e.target.blur()}
        sx={{ mt: 1, ...inputText }}
      />
      {typedAt && (
        <Button color="error" size="small" onClick={onDelete} sx={{ alignSelf: 'flex-start', ml: -0.75, mt: 1 }}>
          Delete account
        </Button>
      )}
    </PanelSection>
  )

  return (
    <Box>
      <PanelHead
        label={account.name}
        onClose={onClose}
        value={
          typedAt ? (
            <Row sx={{ ml: -1 }}>
              {balance < 0 && <Box component="span" sx={{ ml: 1, mr: -1 }}>−</Box>}
              <EditableMoney
                label={`${account.name}, ${kind === 'credit' ? 'amount owed' : 'balance'}`}
                value={amount}
                precise
                size={28}
                weight={600}
                onChange={onBalance}
              />
            </Row>
          ) : (
            fmtMoney(balance)
          )
        }
      >
        <Row component="span" gap={0.75}>
          {isOld && <Dot size={6} color="chart.warning" />}
          {updated}
        </Row>
      </PanelHead>
      {typedAt && daysSinceTyped(typedAt) > 0 && (
        <Box sx={{ px: 2.5, mt: -1, pb: 2.5 }}>
          <Button variant="outlined" size="small" onClick={() => onBalance(amount)}>
            Balance hasn’t changed
          </Button>
        </Box>
      )}

      {perks}

      <AccountTrend account={account} folded={card != null} history={history} range={range} onRange={onRange} />

      {isLinkedCard ? (
        <Expander title="Card and account settings" startOpen={!card}>
          <CardSection account={account} card={card} {...cardEdits} />
          {settings}
        </Expander>
      ) : (
        settings
      )}

      {kind === 'investment' && !typedAt && (
        <PanelSection title="Holdings">
          {holdings.length === 0 && (
            <Typography variant="body" sx={{ color: 'text.secondary' }}>
              No holdings to show for this account, only its balance.
            </Typography>
          )}
          {holdings.map((h, i) => (
            <Row key={i} gap={1.5} align="start" sx={{ py: 0.5, typography: 'body', ...tabularNums }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                {h.ticker}
                <Box title={h.name} sx={{ typography: 'label', color: 'text.secondary', ...truncate }}>
                  {h.name}
                </Box>
              </Box>
              <Box sx={{ flex: 'none', textAlign: 'end' }}>
                {fmtDollars(h.value)}
                <Box sx={{ typography: 'label', color: 'text.secondary' }}>{h.detail}</Box>
              </Box>
            </Row>
          ))}
        </PanelSection>
      )}
    </Box>
  )
}
