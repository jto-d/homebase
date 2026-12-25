import { getAccounts } from '@/server/accounts'
import { getBalanceHistory } from '@/server/balances'
import { getCards } from '@/server/cards'
import { AccountsView } from './AccountsView'

export default async function AccountsPage() {
  const [accounts, cards, history] = await Promise.all([getAccounts(), getCards(), getBalanceHistory()])
  return <AccountsView accounts={accounts} cards={cards} history={history} />
}
