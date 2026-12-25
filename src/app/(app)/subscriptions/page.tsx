import { getSubscriptions, getSubscriptionsLine } from '@/server/subscriptions'
import { SubscriptionsView } from './SubscriptionsView'

export default async function SubscriptionsPage() {
  const [data, budgetLine] = await Promise.all([getSubscriptions(), getSubscriptionsLine()])
  return <SubscriptionsView data={data} budgetLine={budgetLine} />
}
