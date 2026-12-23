'use client'

import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/Add'
import AutorenewIcon from '@mui/icons-material/Autorenew'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { CatGlyph, EditableLabel, EditableMoney, ListRow, ProgressBar, Row } from '@/components/ui'
import { fmtDollars, fmtSigned } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import { icon as iconSize, motion, radius } from '@/lib/tokens'
import { COL_W } from './ColHeader'

interface LedgerRowProps {
  label: string
  icon: string
  budget: number
  spent: number
  ytd: number
  annualLimit: number | null
  carried: number
  rollsOver: boolean
  last?: boolean
  onBudget?: (v: number) => void
  onSpent?: (v: number) => void
  onAnnualLimit: (v: number) => void
  onRollover?: (v: boolean) => void
  onRename: (v: string) => void
  onRemove: () => void
  onAdd?: () => void
  expandable?: boolean
  collapsed?: boolean
  onToggleExpand?: () => void
  indent?: boolean
}

export function LedgerRow({
  label,
  icon,
  budget,
  spent,
  ytd,
  annualLimit,
  carried,
  rollsOver,
  last,
  onBudget,
  onSpent,
  onAnnualLimit,
  onRollover,
  onRename,
  onRemove,
  onAdd,
  expandable,
  collapsed,
  onToggleExpand,
  indent,
}: LedgerRowProps) {
  const netSpent = spent - carried
  const remaining = budget - netSpent
  const over = remaining < -0.001
  const isSavings = annualLimit != null

  return (
    <ListRow
      last={last}
      direction="column"
      hover={!!expandable}
      indent={indent}
      onClick={onToggleExpand}
    >
      <Row gap={1}>
        <Row gap={1.5} min0 sx={{ flex: 1 }}>
          {expandable && (
            <ExpandMoreIcon
              sx={{
                fontSize: iconSize.md,
                color: 'text.secondary',
                flexShrink: 0,
                transform: collapsed ? 'rotate(-90deg)' : 'none',
                transition: `transform ${motion.fast}`,
              }}
            />
          )}
          <CatGlyph icon={icon} size={indent ? 28 : 32} tone={isSavings ? 'accent' : 'neutral'} />
          <Box onClick={(e) => e.stopPropagation()} sx={{ minWidth: 0 }}>
            <EditableLabel value={label} onChange={onRename} size={14} weight={500} />
            {rollsOver && carried !== 0 && (
              <Typography variant="note" sx={{ ...tabularNums, color: 'text.tertiary' }}>
                {carried > 0 ? '+' : '−'}
                {fmtDollars(Math.abs(carried))} carried
              </Typography>
            )}
          </Box>
        </Row>

        <Row justify="end" gap={0.5} sx={{ width: COL_W }}>
          {onBudget ? (
            <EditableMoney value={budget} onChange={onBudget} weight={500} />
          ) : (
            <Typography variant="bodyStrong" sx={{ ...tabularNums, fontWeight: 500 }}>
              {fmtDollars(budget)}
            </Typography>
          )}
        </Row>

        <Row justify="end" sx={{ width: COL_W }}>
          {onSpent ? (
            <EditableMoney value={spent} onChange={onSpent} weight={500} />
          ) : (
            <Typography variant="bodyStrong" sx={{ ...tabularNums, fontWeight: 500, color: 'text.tertiary' }}>
              {rollsOver ? fmtSigned(netSpent) : fmtDollars(spent)}
            </Typography>
          )}
        </Row>

        <Row justify="end" sx={{ width: COL_W, pr: 1 }}>
          <Typography
            variant="bodyStrong"
            sx={{
              ...tabularNums,
              color: over ? 'error.main' : remaining < budget * 0.12 ? 'warning.main' : 'text.secondary',
            }}
          >
            {fmtSigned(remaining)}
          </Typography>
        </Row>

        <Row gap={0.25} sx={{ minWidth: 28, justifyContent: 'center' }}>
          {onRollover && (
            <IconButton
              size="small"
              title={rollsOver ? 'Rolls over — unspent budget carries forward' : 'Rolls over'}
              onClick={(e) => {
                e.stopPropagation()
                onRollover(!rollsOver)
              }}
              sx={{
                width: 24,
                height: 24,
                borderRadius: radius.inner,
                color: rollsOver ? 'primary.main' : 'text.disabled',
                bgcolor: rollsOver ? 'primary.light' : 'transparent',
                '&:hover': { color: rollsOver ? 'primary.dark' : 'text.secondary', bgcolor: 'hover.control' },
              }}
            >
              <AutorenewIcon sx={{ fontSize: iconSize.md }} />
            </IconButton>
          )}
          {onAdd && (
            <IconButton
              size="small"
              title="Add line item"
              onClick={(e) => {
                e.stopPropagation()
                onAdd()
              }}
              sx={{
                width: 24,
                height: 24,
                borderRadius: radius.inner,
                color: 'text.disabled',
                '&:hover': { color: 'text.secondary', bgcolor: 'hover.control' },
              }}
            >
              <AddIcon sx={{ fontSize: iconSize.md }} />
            </IconButton>
          )}
          <IconButton
            size="small"
            title="Remove"
            onClick={(e) => {
              e.stopPropagation()
              onRemove()
            }}
            sx={{
              width: 24,
              height: 24,
              borderRadius: radius.inner,
              color: 'text.disabled',
              '&:hover': { color: 'error.main', bgcolor: 'error.light' },
            }}
          >
            <DeleteOutlinedIcon sx={{ fontSize: iconSize.md }} />
          </IconButton>
        </Row>
      </Row>

      {isSavings && <AnnualLimitBar ytd={ytd} annualLimit={annualLimit} onAnnualLimit={onAnnualLimit} />}
    </ListRow>
  )
}

function AnnualLimitBar({
  ytd,
  annualLimit,
  onAnnualLimit,
}: {
  ytd: number
  annualLimit: number
  onAnnualLimit: (v: number) => void
}) {
  const ratio = annualLimit > 0 ? ytd / annualLimit : 0
  const barColor = ratio >= 1 ? 'chart.over' : ratio >= 0.85 ? 'chart.warning' : 'chart.spent'
  const textColor = ratio >= 1 ? 'error.main' : ratio >= 0.85 ? 'warning.main' : 'text.secondary'

  return (
    <Box sx={{ mt: 1, maxWidth: 340 }} onClick={(e) => e.stopPropagation()}>
      <Row justify="between" sx={{ mb: 0.5 }}>
        <Typography variant="note" sx={{ color: 'text.tertiary' }}>
          Annual limit · YTD
        </Typography>
        <Row gap={0.25}>
          <Typography variant="note" sx={{ color: textColor, fontWeight: 600, ...tabularNums }}>
            {fmtDollars(ytd)} of
          </Typography>
          <EditableMoney value={annualLimit} onChange={onAnnualLimit} size={11} weight={600} />
        </Row>
      </Row>
      <ProgressBar value={ratio} color={barColor} thin />
    </Box>
  )
}
