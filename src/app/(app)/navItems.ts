import AccountBalanceIcon from '@mui/icons-material/AccountBalanceOutlined'
import DonutLargeIcon from '@mui/icons-material/DonutLargeOutlined'
import FactCheckIcon from '@mui/icons-material/FactCheckOutlined'
import HandshakeIcon from '@mui/icons-material/HandshakeOutlined'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLongOutlined'

export const NAV_ITEMS = [
  { href: '/budget', label: 'Budget', Icon: DonutLargeIcon },
  { href: '/briefing', label: 'Briefing', Icon: FactCheckIcon },
  { href: '/transactions', label: 'Transactions', Icon: ReceiptLongIcon },
  { href: '/accounts', label: 'Accounts', Icon: AccountBalanceIcon },
  { href: '/split', label: 'Split', Icon: HandshakeIcon },
]

export const focusRing = {
  '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' },
}
