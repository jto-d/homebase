import {
  CountryCode,
  Products,
  TransactionsUpdateStatus,
  type AccountBase,
  type Transaction as PlaidTransaction,
} from 'plaid'
import { z } from 'zod'
import type { PlaidItem } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { roundCents } from '@/lib/budget'
import { publicMessage, UserFacingError } from '@/lib/errors'
import { plaidClient, plaid, SIGN_IN_AGAIN, upsertPlaidAccounts } from '@/lib/plaid'
import { addDays, budgetStartOf, isoDay, monthRange, parseDateOnly, utcToday } from '@/lib/date'
import { saveBalances } from './balances'
import { saveExpected } from './expected'
import { reopenRefunded } from './refunds'
import { assertMember } from './household'
import { requireHousehold } from './session'
import { lockCharges } from './transactions'

const MINUTE = 60_000
const FRESH_FOR = 60 * MINUTE
const RETRY_AFTER = 10 * MINUTE
const NEW_BANK_RETRY = 2 * MINUTE

const OLD_REFUND_DAYS = 60
const NOT_REFUNDS = new Set(['INCOME', 'TRANSFER_IN', 'TRANSFER_OUT', 'LOAN_PAYMENTS', 'LOAN_DISBURSEMENTS'])

const SHARE_TYPES = new Set(['equity', 'etf', 'mutual fund'])

export type Holding = {
  ticker: string
  name: string
  detail: string
  value: number
}

export async function getBanks() {
  const { householdId } = await requireHousehold()
  const items = await prisma.plaidItem.findMany({
    where: { householdId },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, institutionName: true, lastSyncedAt: true, nextSyncAt: true, syncError: true },
  })
  return items.map((item) => ({
    ...item,
    lastSyncedAt: item.lastSyncedAt?.toISOString() ?? null,
    nextSyncAt: item.nextSyncAt?.toISOString() ?? null,
    needsSignIn: item.syncError === SIGN_IN_AGAIN,
  }))
}

export type Bank = Awaited<ReturnType<typeof getBanks>>[number]

export async function syncBanks(householdId: string): Promise<void> {
  const [items, household] = await Promise.all([
    prisma.plaidItem.findMany({ where: { householdId } }),
    prisma.household.findUniqueOrThrow({
      where: { id: householdId },
      select: { budgetStartYear: true, budgetStartMonth: true },
    }),
  ])

  const start = budgetStartOf(household)
  const cutoff = start && monthRange(start).gte

  await Promise.all(items.map((item) => syncBank(item, cutoff)))
  await prisma.$transaction((tx) => saveBalances(tx, householdId))
  await saveExpected(householdId)
}

async function claim(id: string): Promise<PlaidItem | null> {
  const now = Date.now()
  const { count } = await prisma.plaidItem.updateMany({
    where: { id, OR: [{ nextSyncAt: null }, { nextSyncAt: { lte: new Date(now) } }] },
    data: { nextSyncAt: new Date(now + FRESH_FOR) },
  })
  return count === 0 ? null : prisma.plaidItem.findUnique({ where: { id } })
}

async function syncBank({ id }: PlaidItem, cutoff: Date | null): Promise<void> {
  const item = await claim(id)
  if (!item) return
  try {
    const ready = item.investmentsOnly || (await syncTransactions(item, cutoff))
    await syncBalances(item)
    await prisma.plaidItem.update({
      where: { id },
      data: {
        lastSyncedAt: new Date(),
        syncError: null,
        ...(ready ? {} : { nextSyncAt: new Date(Date.now() + NEW_BANK_RETRY) }),
      },
    })
  } catch (error) {
    await prisma.plaidItem.updateMany({
      where: { id },
      data: { syncError: publicMessage(error), nextSyncAt: new Date(Date.now() + RETRY_AFTER) },
    })
  }
}

async function syncBalances(item: PlaidItem): Promise<void> {
  const { data } = await plaid(() => plaidClient.accountsGet({ access_token: item.accessToken }))
  const hasInvestment = item.investmentsOnly || data.accounts.some((a) => a.type === 'investment')
  const holdings = hasInvestment ? await holdingsByAccount(item.accessToken) : null

  await prisma.$transaction(async (tx) => {
    const ids = await upsertPlaidAccounts(tx, item.id, data.accounts)
    await tx.plaidAccount.updateMany({
      where: { itemId: item.id, id: { notIn: [...ids.values()] } },
      data: { balance: null },
    })
    for (const { account_id, type, balances } of data.accounts) {
      await tx.plaidAccount.update({
        where: { plaidAccountId: account_id },
        data: {
          balance: type === 'credit' || type === 'loan' ? 0 - (balances.current ?? 0) : (balances.current ?? balances.available ?? 0),
          ...(holdings ? { holdings: holdings.get(account_id) ?? [] } : {}),
        },
      })
    }
  })
}

async function holdingsByAccount(accessToken: string): Promise<Map<string, Holding[]> | null> {
  try {
    const { data } = await plaid(() => plaidClient.investmentsHoldingsGet({ access_token: accessToken }))
    const securities = new Map(data.securities.map((s) => [s.security_id, s]))
    const byAccount = new Map<string, Holding[]>()
    for (const h of data.holdings) {
      const security = securities.get(h.security_id)
      const list = byAccount.get(h.account_id) ?? []
      list.push({
        ticker: security?.ticker_symbol ?? '—',
        name: security?.name ?? 'Unknown security',
        detail: security?.type && SHARE_TYPES.has(security.type) ? `${Math.round(h.quantity * 100) / 100} sh` : '',
        value: h.institution_value,
      })
      byAccount.set(h.account_id, list)
    }
    return byAccount
  } catch {
    return null
  }
}

async function readRefunds(accessToken: string): Promise<PlaidTransaction[]> {
  const from = addDays(isoDay(utcToday()), -OLD_REFUND_DAYS)
  const found: PlaidTransaction[] = []
  let cursor: string | undefined
  let hasMore = true
  while (hasMore) {
    const { data } = await plaid(() => plaidClient.transactionsSync({ access_token: accessToken, cursor }))
    found.push(...data.added.filter((txn) => isRefund(txn) && txn.date >= from))
    cursor = data.next_cursor
    hasMore = data.has_more
  }
  return found
}

const isRefund = (txn: PlaidTransaction) =>
  !txn.pending && txn.amount < 0 && !NOT_REFUNDS.has(txn.personal_finance_category?.primary ?? '')

async function syncTransactions(item: PlaidItem, cutoff: Date | null): Promise<boolean> {
  const { householdId } = item
  let cursor = item.cursor ?? undefined
  let status: TransactionsUpdateStatus | undefined
  const added: PlaidTransaction[] = []
  const modified: PlaidTransaction[] = []
  const removedIds: string[] = []
  const accounts = new Map<string, AccountBase>()

  let hasMore = true
  while (hasMore) {
    const res = await plaid(() => plaidClient.transactionsSync({ access_token: item.accessToken, cursor }))
    added.push(...res.data.added)
    modified.push(...res.data.modified)
    removedIds.push(...res.data.removed.map((r) => r.transaction_id))
    for (const acct of res.data.accounts) accounts.set(acct.account_id, acct)
    cursor = res.data.next_cursor
    status = res.data.transactions_update_status
    hasMore = res.data.has_more
  }

  const started = (txn: PlaidTransaction) => cutoff == null || parseDateOnly(txn.date) >= cutoff
  const inScope = (txn: PlaidTransaction) => !txn.pending && txn.amount > 0 && started(txn)
  const oldRefunds = item.cursor != null && !item.refundsRead ? await readRefunds(item.accessToken) : []
  const refunds = [...oldRefunds, ...added.filter(isRefund)].filter(started)

  const toAdd = added.filter(inScope)
  const toUpdate = modified.filter(inScope)

  await prisma.$transaction(async (tx) => {
    const accountMap = await upsertPlaidAccounts(tx, item.id, [...accounts.values()])

    if (toAdd.length > 0) {
      await tx.transaction.createMany({
        data: toAdd.map((txn) => ({
          householdId,
          merchant: txn.merchant_name ?? txn.name,
          date: parseDateOnly(txn.date),
          amount: txn.amount,
          ownerId: item.ownerId,
          plaidTransactionId: txn.transaction_id,
          accountId: accountMap.get(txn.account_id) ?? null,
        })),
        skipDuplicates: true,
      })
    }

    await tx.refund.createMany({
      data: refunds.map((txn) => ({
        householdId,
        merchant: txn.merchant_name ?? txn.name,
        date: parseDateOnly(txn.date),
        amount: -txn.amount,
        ownerId: item.ownerId,
        plaidTransactionId: txn.transaction_id,
        accountId: accountMap.get(txn.account_id) ?? null,
      })),
      skipDuplicates: true,
    })

    const updated = await tx.transaction.findMany({
      where: { householdId, plaidTransactionId: { in: toUpdate.map((txn) => txn.transaction_id) } },
      select: { id: true },
    })
    await lockCharges(tx, householdId, updated.map((t) => t.id))

    for (const txn of toUpdate) {
      const existing = await tx.transaction.findUnique({
        where: { plaidTransactionId: txn.transaction_id },
      })
      if (!existing) continue

      const overridden = existing.originalAmount != null
      const bill = existing.amount.plus(existing.refund)
      const amountChanged = !bill.equals(txn.amount)
      const refund = Math.min(existing.refund.toNumber(), txn.amount)
      if (!overridden && amountChanged) {
        await tx.transactionSplit.deleteMany({ where: { transactionId: existing.id } })
      }
      await tx.transaction.update({
        where: { id: existing.id },
        data: {
          merchant: txn.merchant_name ?? txn.name,
          date: parseDateOnly(txn.date),
          accountId: accountMap.get(txn.account_id) ?? existing.accountId,
          ...(overridden
            ? { originalAmount: bill.equals(txn.amount) ? null : txn.amount }
            : {
                amount: roundCents(txn.amount - refund),
                refund,
                ...(amountChanged ? { shared: null } : {}),
              }),
        },
      })
    }

    for (const txn of modified.filter((txn) => !txn.pending && txn.amount < 0)) {
      const changed = { plaidTransactionId: txn.transaction_id, NOT: { amount: -txn.amount } }
      await reopenRefunded(tx, householdId, changed)
      await tx.refund.updateMany({
        where: { householdId, plaidTransactionId: txn.transaction_id },
        data: { merchant: txn.merchant_name ?? txn.name, date: parseDateOnly(txn.date), amount: -txn.amount },
      })
    }

    if (removedIds.length > 0) {
      await reopenRefunded(tx, householdId, { plaidTransactionId: { in: removedIds } })
      await tx.refund.deleteMany({ where: { householdId, plaidTransactionId: { in: removedIds } } })
      await tx.transaction.deleteMany({
        where: { householdId, plaidTransactionId: { in: removedIds } },
      })
    }

    await tx.plaidItem.update({ where: { id: item.id }, data: { cursor, refundsRead: true } })
  })

  return status !== TransactionsUpdateStatus.NotReady && status !== TransactionsUpdateStatus.InitialUpdateComplete
}

export async function createPlaidLinkToken(
  userId: string,
  { investments }: { investments?: boolean }
): Promise<string> {
  const redirectUri = process.env.PLAID_REDIRECT_URI
  const res = await plaid(() =>
    plaidClient.linkTokenCreate({
      user: { client_user_id: userId },
      client_name: 'Homebase',
      products: investments ? [Products.Investments] : [Products.Transactions],
      country_codes: [CountryCode.Us],
      language: 'en',
      ...(redirectUri ? { redirect_uri: redirectUri } : {}),
    })
  )
  return res.data.link_token
}

export async function createSignInToken(householdId: string, userId: string, id: string): Promise<string> {
  const item = await prisma.plaidItem.findFirst({ where: { id, householdId }, select: { accessToken: true } })
  if (!item) throw new UserFacingError('Bank not found')
  const res = await plaid(() =>
    plaidClient.linkTokenCreate({
      access_token: item.accessToken,
      user: { client_user_id: userId },
      client_name: 'Homebase',
      country_codes: [CountryCode.Us],
      language: 'en',
    })
  )
  return res.data.link_token
}

export async function resumeSync(householdId: string, id: string): Promise<void> {
  const { count } = await prisma.plaidItem.updateMany({
    where: { id, householdId },
    data: { syncError: null, nextSyncAt: null },
  })
  if (count === 0) throw new UserFacingError('Bank not found')
}

export const linkedAccount = z.object({
  id: z.string(),
  name: z.string(),
  mask: z.string().nullish(),
  type: z.string(),
  subtype: z.string().nullish(),
})

type LinkedAccount = z.infer<typeof linkedAccount>

const isSameAccount = (a: Omit<LinkedAccount, 'id'>, b: Omit<LinkedAccount, 'id'>) =>
  a.type === b.type && (a.mask && b.mask ? a.mask === b.mask : a.name === b.name)

async function assertNotLinked(householdId: string, institutionName: string, accounts: LinkedAccount[]) {
  const saved = await prisma.plaidAccount.findMany({
    where: { item: { householdId, institutionName } },
    select: { name: true, mask: true, type: true },
  })
  const repeat = accounts.find((a) => saved.some((s) => isSameAccount(a, s)))
  if (!repeat) return
  const name = repeat.mask ? `${repeat.name} •${repeat.mask}` : repeat.name
  throw new UserFacingError(
    `${name} at ${institutionName} is already connected, so nothing was added. To add other accounts, leave this one out. If the bank stopped updating, choose “Sign in again” in its warning.`
  )
}

export async function linkPlaidItem(
  householdId: string,
  { publicToken, institutionName, accounts, ownerId, investmentsOnly }: {
    publicToken: string
    institutionName: string
    accounts: LinkedAccount[]
    ownerId?: string | null
    investmentsOnly?: boolean
  }
): Promise<void> {
  if (ownerId) await assertMember(householdId, ownerId)

  await assertNotLinked(householdId, institutionName, accounts)

  const exchange = await plaid(() => plaidClient.itemPublicTokenExchange({ public_token: publicToken }))

  await prisma.plaidItem.create({
    data: {
      householdId,
      itemId: exchange.data.item_id,
      accessToken: exchange.data.access_token,
      institutionName,
      ownerId: ownerId ?? null,
      investmentsOnly,
      accounts: { create: accounts.map(({ id, ...account }) => ({ plaidAccountId: id, ...account })) },
    },
  })
}
