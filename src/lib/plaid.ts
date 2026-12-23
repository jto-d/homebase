import { Configuration, PlaidApi, PlaidEnvironments, type AccountBase } from 'plaid'
import type { Prisma } from '@prisma/client'
import { UserFacingError } from '@/lib/errors'

const env = (process.env.PLAID_ENV ?? 'sandbox') as keyof typeof PlaidEnvironments

export const plaidClient = new PlaidApi(
  new Configuration({
    basePath: PlaidEnvironments[env],
    baseOptions: {
      adapter: 'fetch',
      headers: {
        'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID!,
        'PLAID-SECRET': process.env.PLAID_SECRET!,
      },
    },
  })
)

export async function plaid<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call()
  } catch (e) {
    const data = (e as { response?: { data?: { error_code?: string; error_message?: string } } })
      .response?.data
    if (!data?.error_message) throw e
    console.error('Plaid error', data)
    throw new UserFacingError(`Plaid: ${data.error_message}`)
  }
}

export async function upsertPlaidAccounts(
  tx: Prisma.TransactionClient,
  itemId: string,
  accounts: AccountBase[]
): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  for (const acct of accounts) {
    const row = await tx.plaidAccount.upsert({
      where: { plaidAccountId: acct.account_id },
      create: {
        plaidAccountId: acct.account_id,
        name: acct.name,
        mask: acct.mask,
        type: acct.type,
        subtype: acct.subtype,
        itemId,
      },
      update: {
        name: acct.name,
        mask: acct.mask,
        type: acct.type,
        subtype: acct.subtype,
      },
    })
    map.set(acct.account_id, row.id)
  }
  return map
}
