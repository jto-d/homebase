/**
 * Balances and holdings for the household's linked accounts.
 *
 * Functions taking `householdId` do no auth of their own — see src/server/budget.ts.
 */
import type { AccountBase, Holding as PlaidHolding, Security } from 'plaid'
import { prisma } from '@/lib/prisma'
import { publicMessage, UserFacingError } from '@/lib/errors'
import { plaidClient, plaid, upsertPlaidAccounts } from '@/lib/plaid'
import { requireHousehold } from './session'

/** Equities/ETFs/mutual funds have a share count worth showing; everything else doesn't. */
const SHARE_TYPES = new Set(['equity', 'etf', 'mutual fund'])

/**
 * Every cash and investment account across the household's linked banks,
 * with live balances (and holdings, for investment accounts) pulled from
 * Plaid on every call — there is no balance column to go stale.
 */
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

      // Plaid types some accounts (e.g. a Merrill CMA) as `depository` even
      // though they hold securities — investmentsOnly is the household's own
      // signal that this item is a brokerage, so it forces the holdings call
      // regardless of what Plaid calls the account. Not every account on an
      // investmentsOnly item necessarily has holdings (e.g. a plain checking
      // account linked investments-only), so the call can legitimately fail
      // for accounts with no investments product — caught below rather than
      // failing the whole accounts query.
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
        } catch {
          // No investments product on this item — leave holdings empty.
        }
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
        // Plaid reports a card's current balance as a positive amount owed, and
        // `available` on credit is the remaining credit limit, not a balance — never
        // fall back to it here. Negate so a sum of every account's balance is net worth.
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

/**
 * `accounts` for the viewer's household, gated. A Plaid failure comes back as a
 * message rather than an error page: a bank asking to be re-linked is routine,
 * and the page still has the button for it.
 */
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
