import type { BudgetLine } from '@/server/budget'
import type { CardProduct, EarningKind } from './cardCatalog'
import { rankCards, rankKinds, type RankedKind } from './earning'
import { earningKindsOfLine } from './lineKinds'

interface NamedLine extends Pick<BudgetLine, 'id' | 'label' | 'icon'> {
  kinds: EarningKind[]
}

export interface BestCardRow extends RankedKind {
  id: string
  line: Pick<NamedLine, 'label' | 'icon'>
  where: string | null
  startsLine: boolean
}

const PLACES: Partial<Record<EarningKind, string>> = {
  wholeFoods: 'Whole Foods',
  onlineGroceries: 'ordered online',
  amazon: 'Amazon',
  onlineShopping: 'online',
  lyft: 'Lyft',
  united: 'United',
  chaseTravel: 'booked on Chase Travel',
  streaming: 'streaming',
}

const REST: Partial<Record<EarningKind, string>> = {
  groceries: 'other stores',
  rideshare: 'Uber and others',
  travel: 'everywhere else',
  hotel: 'everywhere else',
}

const EVERYTHING_ELSE: NamedLine = { id: 'other', label: 'Everything else', icon: 'category', kinds: ['other'] }

function linesWithKinds(
  lines: readonly BudgetLine[],
  parentId: string | null = null,
  covered: readonly EarningKind[] = []
): NamedLine[] {
  return lines
    .filter((line) => line.parentId === parentId && !line.isSavings)
    .flatMap((line) => {
      const kinds = earningKindsOfLine(line.label)
      const isGroup = parentId === null
      const below = linesWithKinds(lines, line.id, isGroup ? [] : [...covered, ...kinds])
      const isListed = kinds.some((kind) => !covered.includes(kind)) && !(isGroup && below.length > 0)
      return isListed ? [{ ...line, kinds }, ...below] : below
    })
}

function placeOf(kind: EarningKind, label: string, isOnly: boolean): string | null {
  const place = PLACES[kind] ?? (isOnly ? undefined : REST[kind])
  return place && !label.toLowerCase().includes(place.toLowerCase()) ? place : null
}

export function bestCardRows(lines: readonly BudgetLine[], products: readonly CardProduct[], day: string): BestCardRow[] {
  const usual = rankCards(products, 'other', day)[0]?.centsBack ?? 0
  const compared = linesWithKinds(lines)
    .map((line) => ({ line, ranks: rankKinds(products, line.kinds, day) }))
    .filter(({ ranks }) => ranks.some(({ ranked }) => ranked[0]!.centsBack > usual))
  const rest = { line: EVERYTHING_ELSE, ranks: rankKinds(products, EVERYTHING_ELSE.kinds, day) }

  return [...compared, rest].flatMap(({ line, ranks }) =>
    ranks.map(({ kind, ranked }, i) => ({
      id: `${line.id}-${kind}`,
      line,
      where: placeOf(kind, line.label, ranks.length === 1),
      startsLine: i === 0,
      kind,
      ranked,
    }))
  )
}
