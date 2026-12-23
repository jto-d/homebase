import type { AccountBase, Holding as PlaidHolding, Security } from 'plaid'
import { prisma } from '@/lib/prisma'
import { publicMessage, UserFacingError } from '@/lib/errors'
import { plaidClient, plaid, upsertPlaidAccounts } from '@/lib/plaid'
import { requireHousehold } from './session'

const SHARE_TYPES = new Set(['equity', 'etf', 'mutual fund'])

export async function accounts(householdId: string) {
  const items = await prisma.plaidItem.findMany({ where: { householdId } })

  const perItem = await Promise.all(
    items.map(async (item) => {
      const balances = await plaid(() => plaidClient.accountsBalanceGet({ access_token: item.accessToken }))
      const kept = balances.data.accounts.filter(
        (a: AccountBase) => a.type === 'depository' || a.type === 'investment' || a.type === 'credit'
      )
      if (kept.length === 0) return []

      const existing = await prisma.plaidAccount.findMany({
        where: { itemId: item.id },
        select: { id: true, plaidAccountId: true, nickname: true },
      })
      const byPlaid = new Map(existing.map((row) => [row.plaidAccountId, row]))
      const missing = kept.filter((a) => !byPlaid.has(a.account_id))
      if (missing.length > 0) {
        await prisma.$transaction((tx) => upsertPlaidAccounts(tx, item.id, missing))
        const created = await prisma.plaidAccount.findMany({
          where: { itemId: item.id, plaidAccountId: { in: missing.map((a) => a.account_id) } },
          select: { id: true, plaidAccountId: true, nickname: true },
        })
        for (const row of created) byPlaid.set(row.plaidAccountId, row)
      }

      const hasInvestment = item.investmentsOnly || kept.some((a) => a.type === 'investment')
      const holdingsByAccount = new Map<string, PlaidHolding[]>()
      const securities = new Map<string, Security>()
      if (hasInvestment) {
        try {
          const inv = await plaid(() => plaidClient.investmentsHoldingsGet({ access_token: item.accessToken }))
          for (const s of inv.data.securities) securities.set(s.security_id, s)
          for (const h of inv.data.holdings) {
            if (!holdingsByAccount.has(h.account_id)) holdingsByAccount.set(h.account_id, [])
            holdingsByAccount.get(h.account_id)!.push(h)
          }
        } catch {}
      }

      return kept.map((a) => ({
        id: byPlaid.get(a.account_id)!.id,
        name: byPlaid.get(a.account_id)?.nickname || a.name,
        mask: a.mask,
        kind:
          a.type === 'credit'
            ? 'credit'
            : a.type === 'investment' || holdingsByAccount.has(a.account_id)
              ? 'investment'
              : 'cash',
        subtype: a.subtype,
        institutionName: item.institutionName,
        ownerId: item.ownerId,
        balance: a.type === 'credit' ? -(a.balances.current ?? 0) : a.balances.current ?? a.balances.available ?? 0,
        holdings: (holdingsByAccount.get(a.account_id) ?? []).map((h) => {
          const security = securities.get(h.security_id)
          return {
            ticker: security?.ticker_symbol ?? '—',
            name: security?.name ?? 'Unknown security',
            detail: security?.type && SHARE_TYPES.has(security.type) ? `${Math.round(h.quantity * 100) / 100} sh` : '',
            value: h.institution_value,
          }
        }),
      }))
    })
  )

  const RANK = { cash: 0, investment: 1, credit: 2 } as const
  return perItem
    .flat()
    .sort((a, b) => RANK[a.kind as keyof typeof RANK] - RANK[b.kind as keyof typeof RANK] || Math.abs(b.balance) - Math.abs(a.balance))
}

export type Account = Awaited<ReturnType<typeof accounts>>[number]

export async function getAccounts(): Promise<{ accounts: Account[]; loadError: string | null }> {
  const { householdId } = await requireHousehold()
  try {
    return { accounts: await accounts(householdId), loadError: null }
  } catch (error) {
    return { accounts: [], loadError: publicMessage(error) }
  }
}

export async function renameAccount(householdId: string, { id, name }: { id: string; name: string }): Promise<void> {
  const nickname = name.trim()
  if (!nickname) throw new UserFacingError('Give it a name')

  const { count } = await prisma.plaidAccount.updateMany({
    where: { id, item: { householdId } },
    data: { nickname },
  })
  if (count === 0) throw new UserFacingError('Account not found')
}
