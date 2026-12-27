import Box from '@mui/material/Box'
import { Row, Stack } from '@/components/ui'
import { roundCents, sumMoney, type BudgetTreeNode } from '@/lib/budget'
import { isOver, leavesOf, leftOf } from '@/lib/closing'
import { fmtDollars } from '@/lib/format'
import { tabularNums, truncate } from '@/lib/sx'
import { radius } from '@/lib/tokens'
import { Key } from './Key'
import { Left } from './Left'

export function OverUnderBars({
  roots,
  monthOver,
  overBy,
  slack,
}: {
  roots: BudgetTreeNode[]
  monthOver: boolean
  overBy: number
  slack: number
}) {
  const groups = roots
    .filter((r) => !r.isSavings && (r.children.length > 0 || r.budget !== 0 || r.spent !== 0))
    .map((group) => {
      const over = -sumMoney(leavesOf(group).filter(isOver), leftOf)
      return { group, over, under: Math.max(0, roundCents(leftOf(group) + over)) }
    })
  const most = Math.max(...groups.map((g) => g.over), 0)
  const room = Math.max(...groups.map((g) => g.under), 0)
  const scale = 100 / (most + room || 1)
  const zero = most * scale
  const overColor = monthOver ? 'chart.over' : 'text.disabled'

  return (
    <Stack gap={0.5}>
      <Row gap={3} sx={{ pb: 1 }}>
        <Key color={overColor} name="Over" value={overBy} />
        <Key color="chart.spent" name="Left" value={slack} />
      </Row>
      {groups.map(({ group, over, under }) => (
        <Box
          key={group.id}
          title={`${group.label}: ${fmtDollars(over)} over, ${fmtDollars(under)} left`}
          sx={{ display: 'grid', gridTemplateColumns: '80px minmax(0, 1fr) 64px', columnGap: 1.5, alignItems: 'center', minHeight: 28, typography: 'label', ...tabularNums }}
        >
          <Box component="span" sx={{ color: 'text.secondary', ...truncate }}>
            {group.label}
          </Box>
          <Box sx={{ position: 'relative', height: 28 }}>
            <Box sx={{ position: 'absolute', top: 8, height: 12, right: `${100 - zero}%`, width: `${over * scale}%`, borderTopLeftRadius: radius.inner, borderBottomLeftRadius: radius.inner, bgcolor: overColor }} />
            <Box sx={{ position: 'absolute', top: 8, height: 12, left: `${zero}%`, width: `${under * scale}%`, borderTopRightRadius: radius.inner, borderBottomRightRadius: radius.inner, bgcolor: 'chart.spent' }} />
            <Box sx={{ position: 'absolute', top: 0, bottom: 0, left: `${zero}%`, width: '1px', bgcolor: 'divider' }} />
          </Box>
          <Box component="span" sx={{ textAlign: 'right' }}>
            <Left node={group} monthOver={monthOver} />
          </Box>
        </Box>
      ))}
    </Stack>
  )
}
