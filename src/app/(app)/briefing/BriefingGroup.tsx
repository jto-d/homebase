'use client'

import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { Row, Stack } from '@/components/ui'
import { fmtMoney } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import type { Desk } from './BriefingView'
import { ChargeRow } from './ChargeRow'
import { common, historyWords, plural, total, type Charge, type ChargeGroup } from './digest'
import { Expander } from './Expander'
import { CategoryWord, SplitWord } from './Word'

/** Charges the agent sorted the same way: a sentence to read, correct and approve. */
export function BriefingGroup({ group, desk }: { group: ChargeGroup; desk: Desk }) {
  const { charges } = group
  const noted = group.key === 'noted'
  const n = charges.length
  const merchants = [...new Set(charges.map((c) => c.merchant))]
  const what = plural(n, merchants.length === 1 ? `${merchants[0]} charge` : 'charge')
  const reason = common(charges.map((c) => c.reason))
  const why = [
    merchants.length > 1 && !noted
      ? `${merchants.slice(0, 3).join(', ')}${merchants.length > 3 ? ` and ${merchants.length - 3} more` : ''}.`
      : null,
    noted ? null : reason,
    noted ? null : historyWords(charges, desk.other(charges[0]!)),
  ].filter(Boolean)

  const category = (list: Charge[]) => {
    const value = common(list.map((c) => c.category))
    if (value === undefined) return 'different categories'
    return <CategoryWord value={value} paths={desk.paths(list[0]!)} onChange={(category) => desk.edit(list, { category })} />
  }
  const split = (list: Charge[]) => {
    const value = common(list.map((c) => c.partnerPercent))
    if (value == null) return 'with different splits'
    const set = (partnerPercent: number) => desk.edit(list, { partnerPercent })
    return (
      <SplitWord
        value={value}
        other={desk.other(list[0]!)}
        canSplit={list.every((c) => desk.canSplit(c, c.category))}
        onChange={set}
        onCustom={() => desk.customSplit(list, set)}
      />
    )
  }

  return (
    <Stack
      component="article"
      tabIndex={-1}
      gap={0.75}
      sx={{ py: 2.5, borderTop: '1px solid', borderColor: 'divider', outline: 'none' }}
    >
      <Row align="start" justify="between" gap={1.5} wrap>
        <Typography variant="paragraph" sx={{ flex: '1 1 240px', textWrap: 'pretty', ...tabularNums }}>
          <strong>{what}</strong>
          {noted ? (
            <> sorted from {n === 1 ? 'a note' : 'notes'}, {fmtMoney(total(charges))} in all.</>
          ) : (
            <>
              {' '}
              for {fmtMoney(total(charges))} {n === 1 ? 'goes' : 'go'} to {category(charges)}, {split(charges)}.
            </>
          )}
        </Typography>
        <Button
          variant="outlined"
          size="small"
          aria-label={`Approve ${what}`}
          onClick={() => desk.approve(charges)}
          sx={{ flex: 'none' }}
        >
          Approve
        </Button>
      </Row>
      {why.length > 0 && (
        <Typography variant="body" sx={{ color: 'text.secondary', textWrap: 'pretty' }}>
          {why.join(' ')}
        </Typography>
      )}
      <Expander count={n} startOpen={noted}>
        {charges.map((c, i) => (
          <ChargeRow key={c.id} charge={c} desk={desk} showReason={noted || !reason} last={i === n - 1}>
            {category([c])}, {split([c])}
          </ChargeRow>
        ))}
      </Expander>
    </Stack>
  )
}
