import type { Metadata } from 'next'
import { getSubscriptions, getSubscriptionsLine } from '@/server/subscriptions'
import { SubscriptionsView } from './SubscriptionsView'

export const metadata: Metadata = { title: 'Subscriptions' }

export default async function SubscriptionsPage() {
  const [data, budgetLine] = await Promise.all([getSubscriptions(), getSubscriptionsLine()])
  return <SubscriptionsView data={data} budgetLine={budgetLine} />
}
