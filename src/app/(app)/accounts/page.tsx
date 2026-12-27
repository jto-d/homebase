import type { Metadata } from 'next'
import { getAccounts } from '@/server/accounts'
import { getBalanceHistory } from '@/server/balances'
import { getBudgetLines } from '@/server/budget'
import { getCards } from '@/server/cards'
import { getPoints } from '@/server/points'
import { AccountsView } from './AccountsView'

export const metadata: Metadata = { title: 'Accounts' }

export default async function AccountsPage() {
  const [accounts, cards, history, lines, points] = await Promise.all([
    getAccounts(),
    getCards(),
    getBalanceHistory(),
    getBudgetLines(),
    getPoints(),
  ])
  return <AccountsView accounts={accounts} cards={cards} history={history} lines={lines} points={points} />
}
