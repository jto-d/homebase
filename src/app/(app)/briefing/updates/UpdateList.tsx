'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import { Chevron, ExitList, Row } from '@/components/ui'
import { daysInMonth, monthRange, isoDay } from '@/lib/date'
import type { ExpiringCredit, Update, UpdateOf } from '@/lib/updates'
import { CreditsExpire } from './CreditsExpire'
import { LastMonth } from './LastMonth'
import { LastWeek } from './LastWeek'
import { MonthPace } from './MonthPace'
import { OldBalance } from './OldBalance'
import { PriceRise } from './PriceRise'
import { RenewsSoon } from './RenewsSoon'
import { RunningHigh } from './RunningHigh'
import { waitingBetween } from './waiting'

const SHOWN_FIRST = 3

interface UpdateActions {
  onCredit: (update: UpdateOf<'credits'>, credit: ExpiringCredit, amount: number) => void
  onMoved: (update: UpdateOf<'close'>) => void
  onBalance: (update: UpdateOf<'balance'>, amount: number) => void
  onCancelled: (update: UpdateOf<'renewal'>) => void
}

export function UpdateList({
  updates,
  ownerId,
  waiting,
  onCredit,
  onMoved,
  onBalance,
  onCancelled,
}: UpdateActions & {
  updates: Update[]
  ownerId: string
  waiting: readonly { date: string; amount: number }[]
}) {
  const [open, setOpen] = useState(false)
  const first = Math.max(SHOWN_FIRST, updates.findLastIndex((u) => u.kind === 'renewal') + 1)
  const more = updates.length - first

  function show(update: Update) {
    switch (update.kind) {
      case 'credits':
        return (
          <CreditsExpire
            key={update.id}
            update={update}
            ownerId={ownerId}
            onUse={(credit, amount) => onCredit(update, credit, amount)}
          />
        )
      case 'renewal':
        return <RenewsSoon key={update.id} update={update} ownerId={ownerId} onCancelled={() => onCancelled(update)} />
      case 'pace': {
        const first = isoDay(monthRange(update.month).gte)
        const last = `${first.slice(0, 8)}${daysInMonth(update.month)}`
        return <MonthPace key={update.id} update={update} waiting={waitingBetween(waiting, first, last)} />
      }
      case 'close':
        return <LastMonth key={update.id} update={update} onMoved={() => onMoved(update)} />
      case 'week':
        return <LastWeek key={update.id} update={update} waiting={waitingBetween(waiting, update.from, update.to)} />
      case 'high':
        return <RunningHigh key={update.id} update={update} ownerId={ownerId} />
      case 'price':
        return <PriceRise key={update.id} update={update} ownerId={ownerId} />
      case 'balance':
        return <OldBalance key={update.id} update={update} onBalance={(amount) => onBalance(update, amount)} />
    }
  }

  return (
    <Box component="section" aria-label="Updates">
      <ExitList grow>{(open ? updates : updates.slice(0, first)).map(show)}</ExitList>
      {more > 0 && (
        <Row sx={{ ml: -1.25 }}>
          <Button variant="subtle" size="small" aria-expanded={open} onClick={() => setOpen(!open)} endIcon={<Chevron open={open} />}>
            {open ? 'Show fewer updates' : `Show ${more} more ${more === 1 ? 'update' : 'updates'}`}
          </Button>
        </Row>
      )}
    </Box>
  )
}
