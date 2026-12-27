import Box from '@mui/material/Box'
import { CatGlyph, Dot, ExitList, Row } from '@/components/ui'
import { fmtNet } from '@/lib/format'
import { COARSE, HOVER, tabularNums, TOUCH_SIZE, truncate } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import type { Account } from '@/server/accounts'
import { BankSignIn } from '../BankSignIn'
import { useHousehold } from '../HouseholdContext'
import { focusRing } from '../navItems'
import { PayerAvatar } from '../transactions/PayerAvatar'
import { groupByKind, oldSince, totalOf, whereHeld } from './accounts'

export const rowId = (id: string) => `account-${id}`

const line = {
  display: 'flex',
  alignItems: 'center',
  gap: 1,
  minHeight: 36,
  [COARSE]: { minHeight: TOUCH_SIZE },
  mx: 1,
  px: 1.5,
  borderRadius: radius.inner,
}

function Mark({ children }: { children: React.ReactNode }) {
  return <Box sx={{ width: 26, flex: 'none', display: 'flex', justifyContent: 'center' }}>{children}</Box>
}

function BankNotices() {
  const { banks } = useHousehold()
  return banks
    .filter((b) => b.syncError)
    .map((b) => (
      <Row
        key={b.id}
        gap={1}
        sx={{ minHeight: 44, px: 2.5, py: 0.75, borderBottom: '1px solid', borderColor: 'divider', typography: 'body', color: 'text.secondary' }}
      >
        <Mark>
          <Dot size={6} color="chart.warning" />
        </Mark>
        <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', textWrap: 'pretty' }}>
          {b.institutionName} isn’t updating. {b.needsSignIn ? 'Its balances may be old.' : b.syncError}
        </Box>
        {b.needsSignIn && <BankSignIn bank={b} outlined />}
      </Row>
    ))
}

function AccountRow({ account, selected, onSelect }: { account: Account; selected: boolean; onSelect: () => void }) {
  const { partner, banks } = useHousehold()
  const old = oldSince(account, banks)
  return (
    <Box
      id={rowId(account.id)}
      component="button"
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      sx={{
        ...line,
        width: 'calc(100% - 16px)',
        border: 0,
        fontFamily: 'inherit',
        typography: 'body',
        color: 'text.primary',
        textAlign: 'start',
        cursor: 'pointer',
        touchAction: 'manipulation',
        bgcolor: selected ? 'hover.control' : 'transparent',
        [HOVER]: { '&:hover': { bgcolor: selected ? 'hover.control' : 'hover.row' } },
        '&:active': { bgcolor: 'hover.control' },
        ...focusRing,
      }}
    >
      {partner && (
        <Mark>
          <PayerAvatar ownerId={account.ownerId} />
        </Mark>
      )}
      <Box component="span" title={account.name} sx={truncate}>
        {account.name}
      </Box>
      <Box component="span" sx={{ flex: '1 1 0', display: { xs: 'none', sm: 'block' }, color: 'text.secondary', ...truncate }}>
        {whereHeld(account)}
      </Box>
      <Row component="span" gap={1.5} sx={{ flex: 'none', ml: 'auto' }}>
        {old && (
          <Row component="span" title={old} gap={0.75} sx={{ typography: 'label', color: 'text.secondary' }}>
            <Dot size={6} color="chart.warning" />
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
              {old}
            </Box>
          </Row>
        )}
        <Box component="span" sx={{ minWidth: 72, textAlign: 'right', ...tabularNums }}>
          {fmtNet(account.balance)}
        </Box>
      </Row>
    </Box>
  )
}

export function AccountList({
  accounts,
  selectedId,
  onSelect,
}: {
  accounts: Account[]
  selectedId: string | undefined
  onSelect: (id: string) => void
}) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <BankNotices />
      <ExitList grow>
        {groupByKind(accounts).map(({ kind, label, icon, items }, i) => (
          <Box
            key={kind}
            component="section"
            aria-label={label}
            sx={{ py: 1, borderTop: i > 0 ? '1px solid' : 'none', borderColor: 'divider' }}
          >
            <Box sx={{ ...line, typography: 'bodyStrong' }}>
              <Mark>
                <Box sx={{ display: 'flex', '&& > *': { bgcolor: 'transparent' } }}>
                  <CatGlyph icon={icon} size={30} />
                </Box>
              </Mark>
              {label}
              <Box component="span" sx={{ ml: 'auto', ...tabularNums }}>
                {fmtNet(totalOf(items))}
              </Box>
            </Box>
            <ExitList grow>
              {items.map((a) => (
                <AccountRow key={a.id} account={a} selected={a.id === selectedId} onSelect={() => onSelect(a.id)} />
              ))}
            </ExitList>
          </Box>
        ))}
      </ExitList>
    </Box>
  )
}
