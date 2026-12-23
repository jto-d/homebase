'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import CheckIcon from '@mui/icons-material/CheckOutlined'
import AddIcon from '@mui/icons-material/AddOutlined'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import ExpandMoreIcon from '@mui/icons-material/ExpandMoreOutlined'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import { EditableMoney, ListRow, Row, Stack } from '@/components/ui'
import { MemberAvatar } from '@/components/MemberAvatar'
import type { Member } from '@/components/MemberAvatar'
import { icon, radius } from '@/lib/tokens'
import { fmtDay, fmtMoney } from '@/lib/format'
import { toCents } from '@/lib/budget'
import type { Transaction } from '@/server/transactions'

/** Budget paths grouped by their first segment, for the category menu. */
export interface CategoryGroup {
  group: string
  paths: string[]
}

interface TransactionRowProps {
  txn: Transaction
  payerLabel: string
  accountLabel: string | null
  /** The other household member for this transaction — whoever didn't pay. Null while solo. */
  counterparty: Member | null
  currentPath: string | null
  /** The counterparty's current share in dollars, or null if undecided/not split. */
  counterpartyAmount: number | null
  categoryGroups: CategoryGroup[]
  onSetCategory: (path: string | null) => void
  onSetShared: (shared: boolean | null) => void
  onSetAmount: (amount: number) => void
  onOpenSplit: () => void
  onDelete: () => void
  last?: boolean
}

const chip = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 0.75,
  px: 1.25,
  py: 0.5,
  border: '1px solid',
  borderColor: 'divider',
  borderRadius: radius.pill,
  bgcolor: 'background.paper',
  color: 'text.secondary',
  typography: 'body',
  fontFamily: 'inherit',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
} as const

export function TransactionRow({
  txn,
  payerLabel,
  accountLabel,
  counterparty,
  currentPath,
  counterpartyAmount,
  categoryGroups,
  onSetCategory,
  onSetShared,
  onSetAmount,
  onOpenSplit,
  onDelete,
  last,
}: TransactionRowProps) {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [kebabAnchor, setKebabAnchor] = useState<HTMLElement | null>(null)
  const hasCategory = currentPath != null
  const original = txn.originalAmount ?? txn.amount
  const edited = toCents(txn.amount) !== toCents(original)
  const canCustomSplit = hasCategory && counterparty != null && txn.shared == null
  const showKebab = edited || canCustomSplit

  return (
    <ListRow last={last} gap={2}>
      <Stack sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="bodyStrong" noWrap>
          {txn.merchant}
        </Typography>
        <Typography variant="label" noWrap sx={{ color: 'text.secondary' }}>
          {fmtDay(txn.date)} · {payerLabel}
          {accountLabel && ` · ${accountLabel}`}
        </Typography>
      </Stack>

      <Row gap={0.75} sx={{ flex: 'none', flexWrap: 'nowrap', justifyContent: 'flex-end' }}>
        {/* Budget category */}
        <Box
          component="button"
          onClick={(e) => setMenuAnchor(e.currentTarget)}
          sx={{
            ...chip,
            ...(hasCategory && {
              borderColor: 'transparent',
              bgcolor: 'primary.light',
              color: 'primary.main',
              fontWeight: 600,
            }),
          }}
        >
          {hasCategory ? <CheckIcon sx={{ fontSize: icon.sm }} /> : <AddIcon sx={{ fontSize: icon.sm }} />}
          {hasCategory ? currentPath : 'Budget'}
          {hasCategory && <ExpandMoreIcon sx={{ fontSize: icon.sm, opacity: 0.7 }} />}
        </Box>
        <Menu anchorEl={menuAnchor} open={menuAnchor != null} onClose={() => setMenuAnchor(null)}>
          {categoryGroups.flatMap((g) => [
            <MenuItem key={`${g.group}-label`} disabled divider sx={{ opacity: '1 !important' }}>
              <Typography variant="overline" sx={{ color: 'text.tertiary' }}>
                {g.group}
              </Typography>
            </MenuItem>,
            ...g.paths.map((path) => (
              <MenuItem
                key={path}
                selected={path === currentPath}
                onClick={() => {
                  onSetCategory(path === currentPath ? null : path)
                  setMenuAnchor(null)
                }}
              >
                {path.includes('›') ? path.split('›').slice(1).join('›').trim() : path}
              </MenuItem>
            )),
          ])}
          {hasCategory && (
            <MenuItem
              onClick={() => {
                onSetCategory(null)
                setMenuAnchor(null)
              }}
              sx={{ color: 'error.main' }}
            >
              Clear budget
            </MenuItem>
          )}
        </Menu>

        {/* Split / File — only once a category is set, and only with a counterparty */}
        {hasCategory && counterparty && txn.shared == null && (
          <>
            <Box
              component="button"
              onClick={() => onSetShared(true)}
              sx={chip}
            >
              <AddIcon sx={{ fontSize: icon.sm }} />
              Split 50/50
            </Box>
            <Box
              component="button"
              onClick={() => onSetShared(false)}
              sx={chip}
            >
              File
            </Box>
          </>
        )}
        {hasCategory && counterparty && txn.shared === true && (
          <Box
            component="button"
            onClick={onOpenSplit}
            title="Click to change the split"
            sx={{ ...chip, color: 'text.primary', fontWeight: 600 }}
          >
            <MemberAvatar member={counterparty} size={19} />
            {Math.abs((counterpartyAmount ?? 0) - txn.amount / 2) < 0.01
              ? 'Split 50/50'
              : Math.abs((counterpartyAmount ?? 0) - txn.amount) < 0.01
                ? `${payerLabel} owes nothing`
                : fmtMoney(counterpartyAmount ?? 0)}
          </Box>
        )}
        {hasCategory && counterparty && txn.shared === false && (
          <Box
            component="button"
            onClick={() => onSetShared(null)}
            title="Click to undo"
            sx={chip}
          >
            Not split
          </Box>
        )}
      </Row>

      <Box sx={{ width: 112, flex: 'none', display: 'flex', justifyContent: 'flex-end' }}>
        <EditableMoney value={txn.amount} onChange={onSetAmount} precise weight={600} />
      </Box>

      {showKebab ? (
        <>
          <IconButton
            size="small"
            aria-label={`More actions for ${txn.merchant}`}
            onClick={(e) => setKebabAnchor(e.currentTarget)}
          >
            <MoreHorizIcon fontSize="small" />
          </IconButton>
          <Menu anchorEl={kebabAnchor} open={kebabAnchor != null} onClose={() => setKebabAnchor(null)}>
            {canCustomSplit && (
              <MenuItem
                onClick={() => {
                  onOpenSplit()
                  setKebabAnchor(null)
                }}
              >
                Custom split
              </MenuItem>
            )}
            {edited && (
              <MenuItem
                onClick={() => {
                  onSetAmount(original)
                  setKebabAnchor(null)
                }}
              >
                Revert to original
              </MenuItem>
            )}
          </Menu>
        </>
      ) : (
        <Box sx={{ width: 30, flex: 'none' }} />
      )}

      <IconButton size="small" aria-label={`Delete ${txn.merchant}`} onClick={onDelete}>
        <DeleteOutlineIcon fontSize="small" />
      </IconButton>
    </ListRow>
  )
}
