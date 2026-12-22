import { monthFromParams } from '@/lib/budget'
import { getTransactionsMonth } from '@/server/transactions'
import { TransactionsView } from './TransactionsView'

export default async function TransactionsPage({ searchParams }: PageProps<'/transactions'>) {
  const month = monthFromParams(await searchParams)
  return <TransactionsView month={month} data={await getTransactionsMonth(month)} />
}
