import type { Metadata } from 'next'
import { monthFromParams } from '@/lib/date'
import { getSplitMonth } from '@/server/split'
import { SplitView } from './SplitView'

export const metadata: Metadata = { title: 'Split' }

export default async function SplitPage({ searchParams }: PageProps<'/split'>) {
  const month = monthFromParams(await searchParams)
  return <SplitView month={month} data={await getSplitMonth(month)} />
}
