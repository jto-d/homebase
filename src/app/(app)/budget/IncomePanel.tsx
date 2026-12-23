'use client'

import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import { EditableLabel, EditableMoney, ListRow, PanelHeader, Row, SurfaceCard } from '@/components/ui'
import { fmtDollars } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import { icon, radius } from '@/lib/tokens'

export interface IncomeRow {
  id: string
  label: string
  sub: string | null
  amount: number
}

export function IncomePanel({
  income,
  total,
  onSetAmount,
  onRename,
  onAdd,
  onRemove,
}: {
  income: IncomeRow[]
  total: number
  onSetAmount: (id: string, v: number) => void
  onRename: (id: string, label: string) => void
  onAdd: () => void
  onRemove: (id: string) => void
}) {
  return (
    <SurfaceCard>
      <PanelHeader
        icon="wallet"
        title="Income"
        subtitle="Net, monthly"
        action={
          <IconButton
            size="small"
            title="Add income source"
            onClick={onAdd}
            sx={{ width: 30, height: 30, borderRadius: radius.inner, color: 'text.secondary' }}
          >
            <AddIcon sx={{ fontSize: icon.lg }} />
          </IconButton>
        }
      />

      {income.map((src, i) => (
        <ListRow key={src.id} last={i === income.length - 1} gap={1.25}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <EditableLabel value={src.label} onChange={(label) => onRename(src.id, label)} size={14} weight={600} />
            {src.sub && (
              <Typography variant="note" sx={{ mt: 0.25, color: 'text.tertiary' }}>
                {src.sub}
              </Typography>
            )}
          </Box>
          <EditableMoney value={src.amount} onChange={(v) => onSetAmount(src.id, v)} weight={600} />
          <IconButton
            size="small"
            title="Remove"
            onClick={() => onRemove(src.id)}
            sx={{
              width: 24,
              height: 24,
              borderRadius: radius.inner,
              color: 'text.disabled',
              '&:hover': { color: 'error.main', bgcolor: 'error.light' },
            }}
          >
            <DeleteOutlinedIcon sx={{ fontSize: icon.md }} />
          </IconButton>
        </ListRow>
      ))}

      {income.length === 0 && (
        <Box sx={{ px: 2.5, py: 3.5, textAlign: 'center' }}>
          <Typography variant="paragraph" sx={{ color: 'text.tertiary' }}>
            No income yet. Add a source to start.
          </Typography>
        </Box>
      )}

      <Row
        align="baseline"
        justify="between"
        sx={{
          px: 2.5,
          py: 1.75,
          borderTop: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.sunken',
        }}
      >
        <Typography variant="label" sx={{ fontWeight: 600, color: 'text.secondary' }}>
          Total monthly income
        </Typography>
        <Typography variant="title" sx={tabularNums}>
          {fmtDollars(total)}
        </Typography>
      </Row>
    </SurfaceCard>
  )
}
