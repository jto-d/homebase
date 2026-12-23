import { monthFromParams } from '@/lib/budget'
import { getBudgetMonth } from '@/server/budget'
import { getHousehold } from '@/server/household'
import { BudgetView } from './BudgetView'

export default async function BudgetPage({ searchParams }: PageProps<'/budget'>) {
  const params = await searchParams
  const month = monthFromParams(params)
  const { meId, household } = await getHousehold()
  // Your own budget unless the URL names a member.
  const ownerId = household.members.find((m) => m.id === params.ownerId)?.id ?? meId

  const data = await getBudgetMonth({ ...month, ownerId })
  return <BudgetView month={month} ownerId={ownerId} data={data} />
}
