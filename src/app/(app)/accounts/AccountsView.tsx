'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Collapse from '@mui/material/Collapse'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/AddOutlined'
import RefreshIcon from '@mui/icons-material/RefreshOutlined'
import ExpandMoreIcon from '@mui/icons-material/ExpandMoreOutlined'
import { MemberAvatar, type Member } from '@/components/MemberAvatar'
import { LinkBankDialog } from '@/components/LinkBankDialog'
import { CatGlyph, EditableLabel, Eyebrow, ListRow, Row, Segmented, Stack, Stat, SurfaceCard } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { fmtDollars, fmtMoney } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { tabularNums, truncate } from '@/lib/sx'
import type { Account } from '@/server/accounts'
import type { ActionResult } from '@/server/action'
import { useHousehold } from '../HouseholdContext'
import { createInvestmentLinkToken, linkInvestmentAccount, renameAccount } from './actions'

const HOUSEHOLD = 'household'

export function AccountsView({ accounts: all, loadError }: { accounts: Account[]; loadError: string | null }) {
  const router = useRouter()
  const { me, partner, members } = useHousehold()
  const [error, setError] = useState<string | null>(null)
  const [linkOpen, setLinkOpen] = useState(false)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [closed, setClosed] = useState<Record<string, boolean>>({})
  const [view, setView] = useState(HOUSEHOLD)
  const [nicknames, setNicknames] = useState<Record<string, string>>({})

  const [refreshing, startRefresh] = useTransition()

  /** Send a write and show its message if it fails. */
  async function send<T>(sent: Promise<ActionResult<T>>): Promise<ActionResult<T>> {
    const result = await attempt(sent)
    setError(result.error ?? null)
    return result
  }

  async function onRename(id: string, name: string) {
    setNicknames((p) => ({ ...p, [id]: name }))
    const { error } = await send(renameAccount({ id, name }))
    if (error == null) return
    setNicknames((p) => {
      const next = { ...p }
      delete next[id]
      return next
    })
  }

  const accounts = view === HOUSEHOLD ? all : all.filter((a) => a.ownerId === view || a.ownerId === null)
  const cash = accounts.filter((a) => a.kind === 'cash')
  const investments = accounts.filter((a) => a.kind === 'investment')
  const credit = accounts.filter((a) => a.kind === 'credit')
  const total = accounts.reduce((sum, a) => sum + a.balance, 0)

  function subLine(a: Account): string {
    const parts = [a.institutionName, a.subtype ? capitalize(a.subtype) : null, a.mask ? `••${a.mask}` : null]
    return parts.filter(Boolean).join(' · ')
  }

  function ownerFor(a: Account) {
    return a.ownerId ? members.find((m) => m.id === a.ownerId) : null
  }

  function renderGroup(label: string, icon: string, tone: 'neutral' | 'accent', items: Account[]) {
    if (items.length === 0) return null
    const groupTotal = items.reduce((sum, a) => sum + a.balance, 0)
    const collapsed = !!closed[label]
    return (
      <Box key={label}>
        <Stack
          direction="row"
          align="center"
          gap={1.25}
          onClick={() => setClosed((p) => ({ ...p, [label]: !p[label] }))}
          sx={{ px: 2.5, py: 1.5, bgcolor: 'grey.50', borderBottom: '1px solid', borderColor: 'divider', cursor: 'pointer', '&:hover': { bgcolor: 'grey.100' } }}
        >
          <ExpandMoreIcon
            sx={{ fontSize: 16, color: 'text.secondary', transform: collapsed ? 'rotate(-90deg)' : 'none', transition: 'transform 0.18s ease' }}
          />
          <CatGlyph icon={icon} tone={tone} size={26} />
          <Eyebrow sx={{ flex: 1 }}>
            {label} <Box component="span" sx={{ color: 'text.disabled', fontWeight: 600 }}>{items.length}</Box>
          </Eyebrow>
          <Typography variant="body2" sx={{ fontWeight: 600, ...tabularNums }}>
            {fmtNet(groupTotal)}
          </Typography>
        </Stack>
        <Collapse in={!collapsed}>
          {items.map((a, i) => (
            <AccountRow
              key={a.id}
              account={a}
              owner={ownerFor(a)}
              name={nicknames[a.id] ?? a.name}
              subLine={subLine(a)}
              last={i === items.length - 1}
              expanded={!!expanded[a.id]}
              onToggle={() => setExpanded((p) => ({ ...p, [a.id]: !p[a.id] }))}
              onRename={(name) => onRename(a.id, name)}
            />
          ))}
        </Collapse>
      </Box>
    )
  }

  return (
    <Stack gap={3} sx={{ maxWidth: 820, mx: 'auto' }}>
      <Row justify="between" align="end">
        <Stat size="xl" label="Net worth" value={loadError ? '—' : fmtNet(total)} />
        <Row gap={1.5}>
          {partner && (
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: HOUSEHOLD, label: 'Household' },
                { value: me.id, label: memberLabel(me), icon: <MemberAvatar member={me} size={18} /> },
                { value: partner.id, label: memberLabel(partner), icon: <MemberAvatar member={partner} size={18} /> },
              ]}
            />
          )}
          <Button
            variant="outlined"
            startIcon={refreshing ? <CircularProgress size={16} /> : <RefreshIcon />}
            disabled={refreshing}
            onClick={() => startRefresh(() => router.refresh())}
          >
            Refresh
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setLinkOpen(true)}>
            Link account
          </Button>
        </Row>
      </Row>

      {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}

      {loadError ? (
        <Alert severity="error">{loadError}</Alert>
      ) : all.length === 0 ? (
        <Stack align="center" gap={1.5} sx={{ py: 8, textAlign: 'center' }}>
          <Typography sx={{ color: 'text.secondary' }}>No accounts linked yet.</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setLinkOpen(true)}>
            Link account
          </Button>
        </Stack>
      ) : accounts.length === 0 ? (
        <Stack align="center" gap={1.5} sx={{ py: 8, textAlign: 'center' }}>
          <Typography sx={{ color: 'text.secondary' }}>
            No accounts for {view === me.id ? memberLabel(me) : partner ? memberLabel(partner) : ''}.
          </Typography>
        </Stack>
      ) : (
        <SurfaceCard>
          {renderGroup('Cash', 'wallet', 'neutral', cash)}
          {renderGroup('Investments', 'trendingUp', 'accent', investments)}
          {renderGroup('Credit cards', 'creditCard', 'neutral', credit)}
          <Row justify="between" align="center" sx={{ px: 2.5, py: 1.75, bgcolor: 'grey.50', borderTop: '1px solid', borderColor: 'divider' }}>
            <Eyebrow>Net worth</Eyebrow>
            <Typography sx={{ fontWeight: 700, ...tabularNums }}>{fmtNet(total)}</Typography>
          </Row>
        </SurfaceCard>
      )}

      <LinkBankDialog
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        members={members}
        meId={me.id}
        title="Link an account"
        subtitle="Savings and investment balances refresh live — nothing is imported."
        createLinkToken={async () => (await send(createInvestmentLinkToken({}))).data ?? null}
        onLinked={async (input) => (await send(linkInvestmentAccount(input))).error == null}
      />
    </Stack>
  )
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** fmtDollars is absolute by design; totals here go negative once credit cards are in. */
function fmtNet(n: number): string {
  return (n < 0 ? '−' : '') + fmtDollars(n)
}

function AccountRow({
  account,
  owner,
  name,
  subLine,
  last,
  expanded,
  onToggle,
  onRename,
}: {
  account: Account
  owner: Member | null | undefined
  name: string
  subLine: string
  last: boolean
  expanded: boolean
  onToggle: () => void
  onRename: (name: string) => void
}) {
  const isInvestment = account.kind === 'investment'
  return (
    <Box>
      <ListRow gap={1.5} last={last && !expanded} hover={isInvestment} onClick={isInvestment ? onToggle : undefined}>
        {owner ? <MemberAvatar member={owner} size={32} /> : <CatGlyph icon="wallet" tone="neutral" size={32} />}
        <Stack sx={{ flex: 1, minWidth: 0 }}>
          <Box onClick={(e) => e.stopPropagation()} sx={{ minWidth: 0 }}>
            <EditableLabel value={name} onChange={onRename} size={14} weight={600} />
          </Box>
          <Typography variant="caption" noWrap sx={{ color: 'text.secondary', ...truncate }}>
            {subLine}
          </Typography>
        </Stack>
        <Typography variant="body2" sx={{ fontWeight: 600, ...tabularNums }}>
          {isInvestment ? fmtDollars(account.balance) : fmtMoney(account.balance)}
        </Typography>
        {isInvestment && (
          <ExpandMoreIcon sx={{ fontSize: 18, color: 'text.secondary', transform: expanded ? 'none' : 'rotate(-90deg)', transition: 'transform 0.18s ease' }} />
        )}
      </ListRow>
      {isInvestment && (
        <Collapse in={expanded}>
          <Box sx={{ px: 2.5, pb: 2, pl: '68px', bgcolor: 'grey.50', borderBottom: last ? 'none' : '1px solid', borderColor: 'divider' }}>
            {account.holdings.length === 0 ? (
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', pt: 1.5 }}>
                Holdings aren&rsquo;t available for this account — tracked by balance only.
              </Typography>
            ) : (
              account.holdings.map((h, i) => (
                <Row key={i} justify="between" gap={1.5} sx={{ py: 1, borderBottom: i === account.holdings.length - 1 ? 'none' : '1px solid', borderColor: 'divider' }}>
                  <Row gap={1} sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, ...tabularNums }}>
                      {h.ticker}
                    </Typography>
                    <Typography variant="caption" noWrap sx={{ color: 'text.secondary', ...truncate }}>
                      {h.name}
                    </Typography>
                  </Row>
                  {h.detail && (
                    <Typography variant="caption" sx={{ color: 'text.secondary', flex: 'none', ...tabularNums }}>
                      {h.detail}
                    </Typography>
                  )}
                  <Typography variant="body2" sx={{ width: 90, textAlign: 'right', fontWeight: 600, flex: 'none', ...tabularNums }}>
                    {fmtDollars(h.value)}
                  </Typography>
                </Row>
              ))
            )}
          </Box>
        </Collapse>
      )}
    </Box>
  )
}
