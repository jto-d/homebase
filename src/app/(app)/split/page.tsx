import { monthFromParams } from '@/lib/budget'
import { getSplitMonth } from '@/server/split'
import { SplitView } from './SplitView'

export default async function SplitPage({ searchParams }: PageProps<'/split'>) {
  const month = monthFromParams(await searchParams)
  return <SplitView month={month} data={await getSplitMonth(month)} />
}
