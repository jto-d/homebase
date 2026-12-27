import AccountBalanceIcon from '@mui/icons-material/AccountBalanceOutlined'
import AutorenewIcon from '@mui/icons-material/AutorenewOutlined'
import DonutLargeIcon from '@mui/icons-material/DonutLargeOutlined'
import FactCheckIcon from '@mui/icons-material/FactCheckOutlined'
import HandshakeIcon from '@mui/icons-material/HandshakeOutlined'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLongOutlined'
import SettingsIcon from '@mui/icons-material/SettingsOutlined'

export const SIDEBAR_ITEMS = [
  { href: '/briefing', label: 'Briefing', Icon: FactCheckIcon },
  { href: '/budget', label: 'Budget', Icon: DonutLargeIcon },
  { href: '/transactions', label: 'Transactions', Icon: ReceiptLongIcon },
  { href: '/accounts', label: 'Accounts', Icon: AccountBalanceIcon },
  { href: '/subscriptions', label: 'Subscriptions', Icon: AutorenewIcon },
  { href: '/split', label: 'Split', Icon: HandshakeIcon },
]

export const SETTINGS_ITEM = { href: '/settings', label: 'Settings', Icon: SettingsIcon }

export const navLabel = (path: string) => [...SIDEBAR_ITEMS, SETTINGS_ITEM].find(({ href }) => href === path)?.label ?? 'Homebase'

export const TAB_ITEMS = SIDEBAR_ITEMS.filter(({ href }) => href !== '/subscriptions')

export const focusRing = {
  '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' },
}
