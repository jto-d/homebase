import Typography from '@mui/material/Typography'
import type { BudgetTreeNode } from '@/lib/budget'
import { isOver, leftOf } from '@/lib/closing'
import { fmtNet } from '@/lib/format'
import { tabularNums } from '@/lib/sx'

export function Left({ node, monthOver, onBand }: { node: BudgetTreeNode; monthOver: boolean; onBand?: boolean }) {
  const over = isOver(node)
  const left = leftOf(node)
  const shown = over ? left : node.isSavings ? Math.max(0, Math.round(left)) : Math.round(left)
  return (
    <Typography
      variant="body"
      component="span"
      sx={{ display: 'block', whiteSpace: 'nowrap', color: over ? (monthOver ? 'error.main' : 'text.secondary') : shown === 0 ? (onBand ? 'text.secondary' : 'text.tertiary') : 'text.primary', ...tabularNums }}
    >
      {fmtNet(shown)}
    </Typography>
  )
}
