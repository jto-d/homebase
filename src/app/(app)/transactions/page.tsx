import type { Metadata } from 'next'
import { monthFromParams } from '@/lib/date'
import { getHousehold } from '@/server/household'
import { getTransactions } from '@/server/transactions'
import { TransactionsView } from './TransactionsView'

export const metadata: Metadata = { title: 'Transactions' }

export default async function TransactionsPage({ searchParams }: PageProps<'/transactions'>) {
  const params = await searchParams
  const { household } = await getHousehold()
  const list = {
    ...monthFromParams(params),
    ownerId: household.members.find((m) => m.id === params.ownerId)?.id ?? '',
    q: typeof params.q === 'string' ? params.q.slice(0, 100) : '',
  }
  return <TransactionsView list={list} data={await getTransactions(list)} />
}
