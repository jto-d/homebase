import { Configuration, PlaidApi, PlaidEnvironments, type AccountBase } from 'plaid'
import type { Prisma } from '@prisma/client'
import { UserFacingError } from '@/lib/errors'

export const SIGN_IN_AGAIN = 'The bank needs you to sign in again.'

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
    const { response, code } = e as {
      response?: { status?: number; data?: { error_code?: string; error_message?: string; request_id?: string } }
      code?: string
    }
    const { error_code, error_message, request_id } = response?.data ?? {}
    console.error('Plaid error', { status: response?.status, code, error_code, error_message, request_id })
    if (error_code === 'ITEM_LOGIN_REQUIRED') throw new UserFacingError(SIGN_IN_AGAIN)
    throw new UserFacingError(error_message ? `Plaid: ${error_message}` : 'Couldn’t reach Plaid.')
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
