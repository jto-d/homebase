'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import Collapse from '@mui/material/Collapse'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/Add'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import { CatGlyph, Chevron, EditableMoney, ExitList, Row } from '@/components/ui'
import type { BudgetTreeNode } from '@/lib/budget'
import { isOver } from '@/lib/closing'
import { clamp01, fmtDollars, plural } from '@/lib/format'
import { COARSE, HOVER, insetStart, listInset, roundedRowInset, tabularNums, TOUCH_SIZE } from '@/lib/sx'
import { icon, motion, radius } from '@/lib/tokens'
import { Left } from './Left'
import { Name } from './Name'

export const ROW = { minHeight: 36, [COARSE]: { minHeight: TOUCH_SIZE } }
const line = { ...ROW, ...roundedRowInset, mx: 1, borderRadius: radius.inner, [HOVER]: { '&:hover': { bgcolor: 'hover.row' }, '&:hover .act': { opacity: 1 } } }
const quietAction = {
  width: 28,
  height: 28,
  borderRadius: radius.inner,
  color: 'text.secondary',
  [`${HOVER} and (pointer: fine)`]: { opacity: 0, transition: ['opacity', 'background-color', 'transform'].map((p) => `${p} ${motion.fast}`).join(', '), '&:focus-visible, &[aria-expanded="true"]': { opacity: 1 } },
}

const LIMIT_FITS = 590
const TURN = 2 * Math.PI

function Ring({ node, monthOver }: { node: BudgetTreeNode; monthOver: boolean }) {
  const { budget, spent } = node
  const over = isOver(node)
  const untouched = budget === 0 && spent === 0
  const used = over ? 1 : budget > 0 ? clamp01(spent / budget) : spent > 0 ? 1 : 0
  const full = !over && !untouched && used > 0.995
  return (
    <Box
      component="svg"
      viewBox="0 0 16 16"
      sx={{ width: 16, height: 16, flex: 'none', color: over ? (monthOver ? 'chart.over' : 'text.secondary') : used > 0 ? 'chart.spent' : 'text.disabled' }}
    >
      <title>{untouched ? 'Not planned' : over ? (monthOver ? 'Over budget' : 'Over, covered') : `${Math.round(used * 100)}% used`}</title>
      {full ? (
        <>
          <circle cx="8" cy="8" r="7" fill="currentColor" />
          <path d="M5 8.2 7.1 10.3 11 6.2" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray={untouched ? '1.6 1.67' : undefined} />
          <circle
            cx="8"
            cy="8"
            r="2"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeDasharray={`${used * TURN * 2} ${TURN * 2}`}
            transform="rotate(-90 8 8)"
          />
        </>
      )}
    </Box>
  )
}

function GroupIcon({ name }: { name: string }) {
  return (
    <Box
      aria-hidden
      sx={{ width: 16, height: 16, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'text.secondary', '& > *': { flex: 'none', bgcolor: 'transparent', color: 'inherit' } }}
    >
      <CatGlyph icon={name} size={30} />
    </Box>
  )
}

function Covered() {
  return (
    <Typography
      variant="label"
      component="span"
      title="Other lines have enough left to cover this"
      sx={{ flex: 'none', px: 1, py: 0.25, borderRadius: radius.pill, bgcolor: 'background.control', color: 'text.secondary', whiteSpace: 'nowrap' }}
    >
      Covered
    </Typography>
  )
}

function NodeMenu({
  label,
  addLabel,
  onAdd,
  expected,
  onUseExpected,
  onDelete,
}: {
  label: string
  addLabel?: string
  onAdd: () => void
  expected?: number
  onUseExpected?: () => void
  onDelete: () => void
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const choose = (run: () => void) => () => {
    setAnchor(null)
    run()
  }
  return (
    <>
      <IconButton
        className="act"
        size="small"
        aria-label={`More actions for ${label}`}
        aria-haspopup="menu"
        aria-expanded={anchor != null}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={quietAction}
      >
        <MoreHorizIcon sx={{ fontSize: icon.md }} />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={anchor != null}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ list: { dense: true } }}
      >
        {expected != null && onUseExpected && <MenuItem onClick={choose(onUseExpected)}>Use expected {fmtDollars(expected)}</MenuItem>}
        {addLabel && <MenuItem onClick={choose(onAdd)}>{addLabel}</MenuItem>}
        <MenuItem onClick={choose(onDelete)} sx={{ color: 'error.main' }}>
          Delete
        </MenuItem>
      </Menu>
    </>
  )
}

export function BudgetList({
  ownerId,
  roots,
  monthOver,
  adding,
  naming,
  onNaming,
  onAdd,
  onRename,
  onDelete,
  onBudget,
  onSpent,
  onLimit,
}: {
  ownerId: string
  roots: BudgetTreeNode[]
  adding: boolean
  naming: string | null
  onNaming: () => void
  monthOver: boolean
  onAdd: (parentId: string) => void
  onRename: (id: string, label: string) => void
  onDelete: (node: BudgetTreeNode) => void
  onBudget: (node: BudgetTreeNode, value: number | null) => void
  onSpent: (id: string, value: number) => void
  onLimit: (node: BudgetTreeNode, value: number) => void
}) {
  const [opened, setOpened] = useState<Record<string, boolean>>({})
  const isOpen = (node: BudgetTreeNode) => opened[node.id] ?? node.parentId == null

  function add(parentId: string) {
    setOpened((prev) => ({ ...prev, [parentId]: true }))
    onAdd(parentId)
  }

  const chevron = (node: BudgetTreeNode) => {
    const open = isOpen(node)
    return (
      <IconButton
        size="small"
        aria-expanded={open}
        aria-label={`${open ? 'Collapse' : 'Expand'} ${node.label}`}
        onClick={() => setOpened((prev) => ({ ...prev, [node.id]: !open }))}
        sx={{ width: 24, height: 24, borderRadius: radius.inner }}
      >
        <Chevron open={open} />
      </IconButton>
    )
  }

  const row = (node: BudgetTreeNode, depth: 1 | 2) => {
    const parent = node.children.length > 0
    const expected = parent ? null : node.expected
    const replaced = expected != null && node.budget !== expected.total
    return (
      <Row key={node.id} sx={{ ...line, columnGap: { xs: 0.75, sm: 1.25 }, ...(depth === 2 && { pl: insetStart(-20) }) }}>
        <Ring node={node} monthOver={monthOver} />
        <Name startNaming={naming === node.id} onNaming={onNaming} value={node.label} onChange={(v) => onRename(node.id, v)} />
        {parent && chevron(node)}
        <Row sx={{ ml: 'auto', flex: 'none', columnGap: { xs: 0.25, sm: 1.5 } }}>
          <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
            {isOver(node) && !monthOver && <Covered />}
            {expected != null && expected.count > 0 && !isOver(node) && (
              <Typography
                variant="label"
                sx={{ display: 'none', color: 'text.secondary', [`@container (min-width: ${LIMIT_FITS}px)`]: { display: 'block' }, ...tabularNums }}
              >
                {replaced ? `Expected ${fmtDollars(expected.total)}` : `From ${plural(expected.count, 'subscription')}`}
              </Typography>
            )}
            {node.isSavings && node.annualLimit != null && (
              <Row gap={0} sx={{ display: 'none', '& button': { minWidth: 0 }, [`@container (min-width: ${LIMIT_FITS}px)`]: { display: 'flex' } }}>
                <Typography variant="label" sx={{ color: 'text.secondary', ...tabularNums }}>
                  {fmtDollars(node.ytd)} this year of
                </Typography>
                <EditableMoney
                  label={`${node.label}, yearly limit`}
                  value={node.annualLimit}
                  onChange={(v) => onLimit(node, v)}
                  size={12}
                  color="text.secondary"
                />
              </Row>
            )}
          </Box>
          <Row justify="end" sx={{ minWidth: { sm: 124 }, '& button': { minWidth: 0 }, typography: 'body', color: 'text.secondary', ...tabularNums }}>
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline-flex' }, alignItems: 'center' }}>
              {node.isSavings && !parent ? (
                <EditableMoney
                  label={`${node.label}, moved`}
                  value={node.spent}
                  onChange={(v) => onSpent(node.id, v)}
                  size={13}
                  color="text.secondary"
                />
              ) : (
                <Box component="span" sx={{ pr: 0.75 }}>
                  {fmtDollars(node.spent)}
                </Box>
              )}
              of
            </Box>
            {parent ? (
              <Box sx={{ px: 1 }}>{fmtDollars(node.budget)}</Box>
            ) : (
              <EditableMoney
                label={`${node.label}, budget`}
                value={node.budget}
                onChange={(v) => onBudget(node, v)}
                onClear={expected ? () => onBudget(node, null) : undefined}
                size={13}
                color="text.secondary"
              />
            )}
          </Row>
          <Box sx={{ width: 56, textAlign: 'right' }}>
            <Left node={node} monthOver={monthOver} />
          </Box>
          <NodeMenu
            label={node.label}
            addLabel={depth === 1 ? 'Add line' : undefined}
            onAdd={() => add(node.id)}
            expected={replaced ? expected.total : undefined}
            onUseExpected={() => onBudget(node, null)}
            onDelete={() => onDelete(node)}
          />
        </Row>
      </Row>
    )
  }

  return (
    <Box sx={{ pt: 1, containerType: 'inline-size' }}>
      <ExitList key={ownerId}>
        {roots.map((group) => (
          <Box key={group.id} component="section" aria-label={group.label} sx={{ pb: 1 }}>
            <Row gap={1.25} sx={{ ...line, bgcolor: 'background.control', [HOVER]: { '&:hover .act': { opacity: 1 } } }}>
              <GroupIcon name={group.icon} />
              <Name strong startNaming={naming === group.id} onNaming={onNaming} value={group.label} onChange={(v) => onRename(group.id, v)} />
              {chevron(group)}
              <Row sx={{ ml: 'auto', flex: 'none', columnGap: { xs: 0.25, sm: 1.5 } }}>
                <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
                  <IconButton
                    className="act"
                    size="small"
                    disabled={adding}
                    aria-label={`Add category to ${group.label}`}
                    title={`Add category to ${group.label}`}
                    onClick={() => add(group.id)}
                    sx={quietAction}
                  >
                    <AddIcon sx={{ fontSize: icon.md }} />
                  </IconButton>
                </Box>
                <Box sx={{ width: 56, textAlign: 'right' }}>
                  <Left onBand node={group} monthOver={monthOver} />
                </Box>
                <NodeMenu label={group.label} addLabel="Add category" onAdd={() => add(group.id)} onDelete={() => onDelete(group)} />
              </Row>
            </Row>
            <Collapse in={isOpen(group)}>
              <Box sx={{ pt: 0.5 }}>
                <ExitList>
                  {group.children.map((category) => (
                    <Box key={category.id}>
                      {row(category, 1)}
                      <Collapse in={isOpen(category)}>
                        <ExitList>{category.children.map((child) => row(child, 2))}</ExitList>
                      </Collapse>
                    </Box>
                  ))}
                </ExitList>
                {group.children.length === 0 && (
                  <Typography variant="body" sx={{ ...listInset, py: 1, color: 'text.tertiary' }}>
                    No categories yet
                  </Typography>
                )}
              </Box>
            </Collapse>
          </Box>
        ))}
      </ExitList>
    </Box>
  )
}
