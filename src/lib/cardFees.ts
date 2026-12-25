import type { Card } from '@/server/cards'
import { sumMoney } from './budget'
import { addDays, cycleAround, shiftMonths } from './date'

export interface CardFee {
  card: Card
  back: number
  nextFee: string | null
}

export function cardFee(card: Card, today: string): CardFee {
  const year = card.openedOn ? cycleAround(today, card.openedOn, 12) : null
  const from = year?.start ?? addDays(shiftMonths(today, -12), 1)
  return {
    card,
    back: sumMoney(card.recentUses.filter(({ day }) => day >= from), ({ amount }) => amount),
    nextFee: year && addDays(year.end, 1),
  }
}
