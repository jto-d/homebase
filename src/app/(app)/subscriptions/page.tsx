import { getSubscriptions } from '@/server/subscriptions'
import { SubscriptionsView } from './SubscriptionsView'

export default async function SubscriptionsPage() {
  return <SubscriptionsView data={await getSubscriptions()} />
}
