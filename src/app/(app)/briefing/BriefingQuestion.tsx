'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { Row, Stack } from '@/components/ui'
import { fmtMoney } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import type { Desk } from './BriefingView'
import { ChargeRow } from './ChargeRow'
import { historyWords, leafName, splitWords, total, type Charge, type ChargeGroup } from './digest'
import { Expander } from './Expander'
import { CategoryWord } from './Word'

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1)

/** One click files every charge given. */
function Answers({ charges, desk }: { charges: Charge[]; desk: Desk }) {
  const first = charges[0]!
  const [picked, setPicked] = useState<string | null>(null)
  const category = picked ?? first.category
  const other = desk.other(first)
  const canSplit = category != null && desk.canSplit(first, category)
  const file = (category: string, partnerPercent: number) =>
    desk.approve(charges.map((c) => ({ ...c, category, partnerPercent })))
  // The plain buttons already cover these.
  const options = first.options.filter((o) => o.category !== category || ![0, 50].includes(o.partnerPercent))

  return (
    <Stack gap={1}>
      {options.length > 0 && (
        <Row gap={1} wrap>
          {options.map((o) => (
            <Button
              key={`${o.category} ${o.partnerPercent}`}
              variant="outlined"
              size="small"
              onClick={() => file(o.category, o.partnerPercent)}
            >
              {leafName(o.category)}
              {desk.solo ? '' : `, ${splitWords(o.partnerPercent, other)}`}
            </Button>
          ))}
        </Row>
      )}
      <Row gap={1} wrap sx={{ typography: 'body' }}>
        <CategoryWord value={category} paths={desk.paths(first)} onChange={setPicked} />
        <Button variant="outlined" size="small" disabled={!category} onClick={() => file(category!, 0)}>
          {desk.solo ? 'File' : capital(splitWords(0, other))}
        </Button>
        {!desk.solo && (
          <>
            <Button variant="outlined" size="small" disabled={!canSplit} onClick={() => file(category!, 50)}>
              {capital(splitWords(50, other))}
            </Button>
            <Button
              variant="subtle"
              size="small"
              disabled={!canSplit}
              onClick={() => desk.customSplit(charges, (percent) => file(category!, percent))}
            >
              Another share…
            </Button>
          </>
        )}
      </Row>
    </Stack>
  )
}

function ask({ merchant, category }: Charge, n: number): string {
  const these = n === 1 ? `this ${merchant} charge` : `these ${n} ${merchant} charges`
  if (category) return `Split ${these}?`
  return n === 1 ? `What was ${merchant}?` : `What were ${these}?`
}

/** Charges the agent left open, asked about once. */
export function BriefingQuestion({ group, desk }: { group: ChargeGroup; desk: Desk }) {
  const { charges } = group
  const first = charges[0]!
  const n = charges.length
  const why = [first.reason, historyWords(charges, desk.other(first))].filter(Boolean)

  return (
    <Stack
      component="article"
      tabIndex={-1}
      gap={1}
      sx={{ py: 2.5, borderTop: '1px solid', borderColor: 'divider', outline: 'none' }}
    >
      <Row justify="between" align="baseline" gap={2}>
        <Typography variant="panelTitle" component="h3">
          {ask(first, n)}
        </Typography>
        <Typography variant="bodyStrong" sx={tabularNums}>
          {fmtMoney(total(charges))}
        </Typography>
      </Row>
      {first.note && <Typography variant="body">&ldquo;{first.note}&rdquo;</Typography>}
      {why.length > 0 && (
        <Typography variant="body" sx={{ color: 'text.secondary', textWrap: 'pretty' }}>
          {why.join(' ')}
        </Typography>
      )}
      <Answers charges={charges} desk={desk} />
      <Expander
        count={n}
        actions={
          <Button variant="subtle" size="small" onClick={() => desk.tell(charges)}>
            {first.note ? 'Change the note' : 'Tell your agent'}
          </Button>
        }
      >
        {charges.map((c, i) => (
          <ChargeRow
            key={c.id}
            charge={c}
            desk={desk}
            showReason={false}
            last={i === n - 1}
            below={n > 1 && <Answers charges={[c]} desk={desk} />}
          />
        ))}
      </Expander>
    </Stack>
  )
}
