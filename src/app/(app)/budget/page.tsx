import { monthFromParams } from '@/lib/budget'
import { getBudgetMonth } from '@/server/budget'
import { getHousehold } from '@/server/household'
import { countUnfiled } from '@/server/transactions'
import { BudgetView } from './BudgetView'

export default async function BudgetPage({ searchParams }: PageProps<'/budget'>) {
  const params = await searchParams
  const month = monthFromParams(params)
  const { meId, household } = await getHousehold()
  // Your own budget unless the URL names a member.
  const ownerId = household.members.find((m) => m.id === params.ownerId)?.id ?? meId

  const [data, unfiledCount] = await Promise.all([getBudgetMonth({ ...month, ownerId }), countUnfiled(month)])
  return <BudgetView month={month} ownerId={ownerId} data={data} unfiledCount={unfiledCount} />
}
