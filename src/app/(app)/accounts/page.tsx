import { getAccounts } from '@/server/accounts'
import { getBalanceHistory } from '@/server/balances'
import { getBudgetLines } from '@/server/budget'
import { getCards } from '@/server/cards'
import { AccountsView } from './AccountsView'

export default async function AccountsPage() {
  const [accounts, cards, history, lines] = await Promise.all([
    getAccounts(),
    getCards(),
    getBalanceHistory(),
    getBudgetLines(),
  ])
  return <AccountsView accounts={accounts} cards={cards} history={history} lines={lines} />
}
