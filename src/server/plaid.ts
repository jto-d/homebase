import { CountryCode, Products, type Transaction as PlaidTransaction, type AccountBase } from 'plaid'
import { prisma } from '@/lib/prisma'
import { UserFacingError } from '@/lib/errors'
import { plaidClient, plaid, upsertPlaidAccounts } from '@/lib/plaid'
import { parseDateOnly, monthRange } from '@/lib/budget'
import { assertMember } from './household'

export async function syncPlaidTransactions(
  householdId: string
): Promise<{ imported: number; updated: number; removed: number }> {
  const [items, household] = await Promise.all([
    prisma.plaidItem.findMany({ where: { householdId, investmentsOnly: false } }),
    prisma.household.findUniqueOrThrow({
      where: { id: householdId },
      select: { budgetStartYear: true, budgetStartMonth: true },
    }),
  ])
  if (items.length === 0) throw new UserFacingError('Link a bank first')

  const cutoff =
    household.budgetStartYear != null && household.budgetStartMonth != null
      ? monthRange({ year: household.budgetStartYear, month: household.budgetStartMonth }).gte
      : null

  let imported = 0
  let updated = 0
  let removed = 0

  for (const item of items) {
    let cursor = item.cursor ?? undefined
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
      hasMore = res.data.has_more
    }

    const inScope = (txn: PlaidTransaction) =>
      !txn.pending && txn.amount > 0 && (cutoff == null || parseDateOnly(txn.date) >= cutoff)

    const toAdd = added.filter(inScope)
    const toUpdate = modified.filter(inScope)

    await prisma.$transaction(async (tx) => {
      const accountMap = await upsertPlaidAccounts(tx, item.id, [...accounts.values()])

      if (toAdd.length > 0) {
        const created = await tx.transaction.createMany({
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
        imported += created.count
      }

      for (const txn of toUpdate) {
        const existing = await tx.transaction.findUnique({
          where: { plaidTransactionId: txn.transaction_id },
        })
        if (!existing) continue

        const overridden = existing.originalAmount != null
        const amountChanged = !existing.amount.equals(txn.amount)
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
              ? { originalAmount: existing.amount.equals(txn.amount) ? null : txn.amount }
              : {
                  amount: txn.amount,
                  ...(amountChanged ? { shared: null } : {}),
                }),
          },
        })
        updated++
      }

      if (removedIds.length > 0) {
        const deleted = await tx.transaction.deleteMany({
          where: { householdId, plaidTransactionId: { in: removedIds } },
        })
        removed += deleted.count
      }

      await tx.plaidItem.update({ where: { id: item.id }, data: { cursor, lastSyncedAt: new Date() } })
    })
  }

  return { imported, updated, removed }
}

export async function createPlaidLinkToken(
  userId: string,
  { investments }: { investments?: boolean | null }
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

export async function linkPlaidItem(
  householdId: string,
  { publicToken, institutionName, ownerId, investmentsOnly }: {
    publicToken: string
    institutionName: string
    ownerId?: string | null
    investmentsOnly?: boolean | null
  }
): Promise<{ id: string }> {
  if (ownerId) await assertMember(householdId, ownerId)

  const exchange = await plaid(() => plaidClient.itemPublicTokenExchange({ public_token: publicToken }))

  return prisma.plaidItem.create({
    data: {
      householdId,
      itemId: exchange.data.item_id,
      accessToken: exchange.data.access_token,
      institutionName,
      ownerId: ownerId ?? null,
      investmentsOnly: investmentsOnly ?? false,
    },
    select: { id: true },
  })
}
