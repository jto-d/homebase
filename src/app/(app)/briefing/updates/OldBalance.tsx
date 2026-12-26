import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import { EditableMoney } from '@/components/ui'
import { fmtDay, plural } from '@/lib/format'
import type { UpdateOf } from '@/lib/updates'
import { Trip } from '../pictures/Trip'
import { UpdateShell } from './UpdateShell'

export function OldBalance({ update, onBalance }: { update: UpdateOf<'balance'>; onBalance: (amount: number) => void }) {
  const { name, balance, checked, days } = update
  const amount = Math.abs(balance)
  return (
    <UpdateShell
      why="No bank updates this account. If it moved, edit the amount here."
      picture={<Trip from={{ caption: `Checked ${fmtDay(checked)}` }} to={{ caption: 'Today' }} waiting />}
      action={
        <Button
          variant="outlined"
          size="small"
          aria-label={`The ${name} balance hasn’t changed`}
          onClick={(e) => e.detail < 2 && onBalance(amount)}
          sx={{ flex: 'none' }}
        >
          Hasn’t changed
        </Button>
      }
    >
      <strong>The {name} balance is {plural(days, 'day')} old.</strong> On {fmtDay(checked)} it was{' '}
      <Box component="span" sx={{ mx: -1 }}>
        <EditableMoney label={`${name} balance`} value={amount} precise weight={600} onChange={onBalance} />
      </Box>
      {balance < 0 && ' owed'}
    </UpdateShell>
  )
}
