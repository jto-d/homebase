import Button from '@mui/material/Button'
import { fmtDollars, monthName } from '@/lib/format'
import type { UpdateOf } from '@/lib/updates'
import { MoveBar } from '../pictures/MoveBar'
import { UpdateShell } from './UpdateShell'

export function LastMonth({ update, onMoved }: { update: UpdateOf<'close'>; onMoved: () => void }) {
  const { month, result, toMove, story, moves } = update
  const ended = Math.round(result) === 0 ? 'on budget' : `${fmtDollars(result)} ${result < 0 ? 'over' : 'under'} budget`
  return (
    <UpdateShell
      why={story}
      picture={toMove > 0 && <MoveBar moves={moves.map(({ label, before, after }) => ({ label, amount: after - before }))} />}
      action={
        toMove > 0 && (
          <Button variant="outlined" size="small" onClick={(e) => e.detail < 2 && onMoved()} sx={{ flex: 'none' }}>
            I moved it
          </Button>
        )
      }
    >
      <strong>
        {monthName(month)} ended {ended}.
      </strong>
      {toMove > 0 && ` There is ${fmtDollars(toMove)} to move to savings.`}
    </UpdateShell>
  )
}
