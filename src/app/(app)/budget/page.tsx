import type { Metadata } from 'next'
import { monthFromParams } from '@/lib/date'
import { getBudgetMonth } from '@/server/budget'
import { getHousehold } from '@/server/household'
import { getSubscriptions } from '@/server/subscriptions'
import { BudgetView } from './BudgetView'

export const metadata: Metadata = { title: 'Budget' }

export default async function BudgetPage({ searchParams }: PageProps<'/budget'>) {
  const params = await searchParams
  const month = monthFromParams(params)
  const { meId, household } = await getHousehold()
  const ownerId = household.members.find((m) => m.id === params.ownerId)?.id ?? meId

  const [data, subscriptions] = await Promise.all([getBudgetMonth({ ...month, ownerId }), getSubscriptions()])
  return <BudgetView month={month} ownerId={ownerId} data={data} subscriptions={subscriptions} />
}
