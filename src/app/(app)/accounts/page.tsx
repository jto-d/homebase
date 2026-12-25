import { getAccounts } from '@/server/accounts'
import { getCards } from '@/server/cards'
import { AccountsView } from './AccountsView'

export default async function AccountsPage() {
  const [accounts, cards] = await Promise.all([getAccounts(), getCards()])
  return <AccountsView accounts={accounts} cards={cards} />
}
