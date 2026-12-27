'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { Row, Stack } from '@/components/ui'
import { capitalize, fmtMoney } from '@/lib/format'
import { firstName } from '@/lib/members'
import { tabularNums } from '@/lib/sx'
import { useHousehold } from '../HouseholdContext'
import { Beside } from './Beside'
import type { Desk } from './BriefingView'
import { ChargeRow } from './ChargeRow'
import { historyWords, leafName, pastSplits, splitWords, total, type Charge, type ChargeGroup } from './digest'
import { Expander } from './Expander'
import { PastSplits } from './pictures/PastSplits'
import { CategoryWord } from './Word'

function Answers({ charges, desk }: { charges: Charge[]; desk: Desk }) {
  const first = charges[0]
  const [picked, setPicked] = useState<string | null>(null)
  const category = picked ?? first.category
  const other = desk.other(first)
  const file = (category: string, partnerPercent: number) =>
    desk.approve(charges.map((c) => ({ ...c, category, partnerPercent })))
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
              onClick={(e) => e.detail < 2 && file(o.category, o.partnerPercent)}
            >
              {leafName(o.category)}
              {desk.solo ? '' : `, ${splitWords(o.partnerPercent, other)}`}
            </Button>
          ))}
        </Row>
      )}
      <Row gap={1} wrap sx={{ typography: 'body' }}>
        <Box sx={{ minWidth: 0, flexBasis: { xs: desk.solo ? 'auto' : '100%', md: 'auto' } }}>
          <CategoryWord value={category} paths={desk.paths(first)} onChange={setPicked} />
        </Box>
        <Button variant="outlined" size="small" disabled={!category} onClick={(e) => e.detail < 2 && file(category!, 0)}>
          {desk.solo ? 'Approve' : capitalize(splitWords(0, other))}
        </Button>
        {!desk.solo && (
          <>
            <Button variant="outlined" size="small" disabled={!category} onClick={(e) => e.detail < 2 && file(category!, 50)}>
              {capitalize(splitWords(50, other))}
            </Button>
            <Button
              variant="subtle"
              size="small"
              disabled={!category}
              onClick={() => desk.customSplit({ charges, files: true, onPick: (percent) => file(category!, percent) })}
            >
              Custom split…
            </Button>
          </>
        )}
      </Row>
    </Stack>
  )
}

function ask({ merchant, category }: Charge, n: number, solo: boolean): string {
  const these = n === 1 ? `this ${merchant} charge` : `these ${n} ${merchant} charges`
  if (category) return `${solo ? 'Approve' : 'Split'} ${these}?`
  return n === 1 ? `What was ${merchant}?` : `What were ${these}?`
}

export function BriefingQuestion({ group, desk }: { group: ChargeGroup; desk: Desk }) {
  const { charges } = group
  const first = charges[0]
  const n = charges.length
  const { me, members } = useHousehold()
  const payer = members.find((m) => m.id === first.ownerId) ?? me
  const payerIsMe = payer.id === me.id
  const past = desk.solo ? null : pastSplits(first)
  const why = [first.reason, historyWords(charges, desk.other(first))].filter(Boolean)

  return (
    <Beside
      picture={past && <PastSplits splits={past} whose={payerIsMe ? 'Your' : `${firstName(payer)}’s`} />}
      below={
        <Expander
          count={n}
          actions={
            <>
              <Button variant="subtle" size="small" onClick={() => desk.tell(charges)}>
                {first.note ? 'Change the note' : 'Tell your agent'}
              </Button>
              {n === 1 && !first.refundExpected && (
                <Button variant="subtle" size="small" onClick={() => desk.expectRefund(first)}>
                  Expecting a refund
                </Button>
              )}
            </>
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
      }
    >
      <Stack gap={1} sx={{ minWidth: 0 }}>
        <Row justify="between" align="baseline" gap={2}>
          <Typography variant="panelTitle" component="h3">
            {ask(first, n, desk.solo)}
          </Typography>
          <Typography variant="bodyStrong" sx={{ flex: 'none', ...tabularNums }}>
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
      </Stack>
    </Beside>
  )
}
