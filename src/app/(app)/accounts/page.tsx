import { getAccounts } from '@/server/accounts'
import { AccountsView } from './AccountsView'

export default async function AccountsPage() {
  return <AccountsView {...await getAccounts()} />
}
