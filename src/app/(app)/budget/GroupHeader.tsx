'use client'

import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { CatGlyph, EditableLabel, ProgressBar, Row } from '@/components/ui'
import { fmtDollars } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import { icon as iconSize, motion, radius } from '@/lib/tokens'

/** The grey band that opens a group. Its money is the sum of the group's rows. */
export function GroupHeader({
  label,
  icon,
  childCount,
  spent,
  budget,
  collapsed,
  onToggle,
  onAdd,
  onRename,
  onRemove,
}: {
  label: string
  icon: string
  childCount: number
  spent: number
  budget: number
  collapsed: boolean
  onToggle: () => void
  onAdd: () => void
  onRename: (label: string) => void
  onRemove: () => void
}) {
  const ratio = budget > 0 ? spent / budget : 0
  const over = spent - budget > 0.001

  return (
    <Row
      onClick={onToggle}
      gap={1}
      sx={{
        cursor: 'pointer',
        px: 2.5,
        py: 1.5,
        bgcolor: 'background.sunken',
        borderBottom: '1px solid',
        borderTop: '1px solid',
        borderColor: 'divider',
        '&:hover': { bgcolor: 'hover.control' },
        transition: `background-color ${motion.fast}`,
      }}
    >
      <ExpandMoreIcon
        sx={{
          fontSize: iconSize.md,
          color: 'text.secondary',
          flexShrink: 0,
          transform: collapsed ? 'rotate(-90deg)' : 'none',
          transition: `transform ${motion.fast}`,
        }}
      />
      <CatGlyph icon={icon} size={26} />
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 0.75 }}>
        {/* The label is editable, but clicking it must not also collapse the group. */}
        <Box onClick={(e) => e.stopPropagation()}>
          <EditableLabel value={label} onChange={onRename} size={13} weight={700} />
        </Box>
        <Typography variant="note" sx={{ color: 'text.tertiary' }}>
          {childCount}
        </Typography>
      </Box>
      <Row gap={1.5}>
        <Typography variant="label" sx={{ color: over ? 'error.main' : 'text.secondary', ...tabularNums }}>
          {fmtDollars(spent)}{' '}
          <Box component="span" sx={{ color: 'text.tertiary' }}>/ {fmtDollars(budget)}</Box>
        </Typography>
        <Box sx={{ width: 52 }}>
          <ProgressBar value={ratio} color={over ? 'chart.over' : 'chart.spent'} thin />
        </Box>
        <IconButton
          size="small"
          title="Add category"
          onClick={(e) => {
            e.stopPropagation()
            onAdd()
          }}
          sx={{ width: 28, height: 28, borderRadius: radius.inner, color: 'text.secondary' }}
        >
          <AddIcon sx={{ fontSize: iconSize.md }} />
        </IconButton>
        <IconButton
          size="small"
          title="Delete group"
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
          sx={{
            width: 28,
            height: 28,
            borderRadius: radius.inner,
            color: 'text.disabled',
            '&:hover': { color: 'error.main', bgcolor: 'error.light' },
          }}
        >
          <DeleteOutlinedIcon sx={{ fontSize: iconSize.md }} />
        </IconButton>
      </Row>
    </Row>
  )
}
