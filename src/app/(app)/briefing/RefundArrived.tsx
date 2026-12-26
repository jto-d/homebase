'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import { Row } from '@/components/ui'
import { monthOf } from '@/lib/date'
import { fmtDay, fmtMoney, monthName } from '@/lib/format'
import { tabularNums } from '@/lib/sx'
import type { ArrivedRefund, ExpectedRefund } from '@/server/refunds'
import { Trip } from './pictures/Trip'
import { UpdateShell } from './updates/UpdateShell'

function reason(refund: ArrivedRefund, charge: ExpectedRefund): string {
  const name = charge.merchant === refund.merchant ? '' : `${charge.merchant} `
  const matches = `It matches the ${fmtMoney(charge.bill)} ${name}charge from ${fmtDay(charge.date)}`
  if (charge.expected > refund.amount) {
    return `${matches}. You expected ${fmtMoney(charge.expected)}, so Homebase keeps waiting for the rest.`
  }
  if (charge.expected > 0) return `${matches}, which you’re waiting on. Your budget already leaves it out.`
  if (!charge.filed) return `${matches}, which isn’t approved yet. Applying it leaves that much out.`
  return `${matches}. Applying it takes the money out of ${monthName(monthOf(charge.date))}, with the same category and split.`
}

export function RefundArrived({
  refund,
  onApply,
  onIgnore,
}: {
  refund: ArrivedRefund
  onApply: (chargeId: string) => void
  onIgnore: () => void
}) {
  const { merchant, amount, options, sure } = refund
  const [picking, setPicking] = useState(!sure)
  const first = options[0]!

  if (!picking) {
    const others = options.length > 1
    return (
      <UpdateShell
        why={reason(refund, first)}
        picture={
          <Trip
            from={{ title: fmtMoney(first.bill), caption: `Bought ${fmtDay(first.date)}` }}
            to={{ title: fmtMoney(amount), caption: `Back ${fmtDay(refund.day)}` }}
          />
        }
        action={
          <Row gap={0.5} wrap>
            <Button
              variant="outlined"
              size="small"
              aria-label={`Apply the ${merchant} refund`}
              onClick={(e) => e.detail < 2 && onApply(first.id)}
            >
              Apply refund
            </Button>
            <Button variant="subtle" size="small" onClick={(e) => e.detail < 2 && (others ? setPicking(true) : onIgnore())}>
              {others ? 'Different charge' : 'Not this charge'}
            </Button>
          </Row>
        }
      >
        <strong>{merchant} refunded {fmtMoney(amount)}.</strong>
      </UpdateShell>
    )
  }

  return (
    <UpdateShell
      why={`It arrived ${fmtDay(refund.day)}. Which charge was it for?`}
      action={
        <Row gap={1} wrap>
          {options.map((c) => (
            <Button key={c.id} variant="outlined" size="small" onClick={(e) => e.detail < 2 && onApply(c.id)} sx={tabularNums}>
              {c.merchant === merchant ? '' : `${c.merchant}, `}
              {fmtDay(c.date)}, {fmtMoney(c.bill)}
            </Button>
          ))}
          <Button variant="subtle" size="small" onClick={(e) => e.detail < 2 && onIgnore()}>
            None of these
          </Button>
        </Row>
      }
    >
      <strong>{merchant} refunded {fmtMoney(amount)}.</strong>
    </UpdateShell>
  )
}
