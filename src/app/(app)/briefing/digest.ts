import { PATH_SEPARATOR, roundCents, shareCents, sumMoney } from '@/lib/budget'
import { plural } from '@/lib/format'
import type { WaitingCharge } from '@/server/briefing'

export interface Charge extends WaitingCharge {
  saved: string | null
  suggestedPercent: number | null
}

export type Edit = Partial<Pick<WaitingCharge, 'category' | 'partnerPercent'>>

export interface ChargeGroup {
  key: string
  charges: Charge[]
}

export const total = (charges: readonly Charge[]) => sumMoney(charges, (c) => c.amount)

export const partnerShare = (c: Charge) => shareCents(c.amount, c.partnerPercent ?? 0) / 100

export const paidBy = (charges: readonly Charge[], personId: string, meId: string) =>
  sumMoney(charges, (c) => ((c.ownerId ?? meId) === personId ? roundCents(c.amount - partnerShare(c)) : partnerShare(c)))

export function common<T>(values: readonly T[]): T | undefined {
  return new Set(values).size === 1 ? values[0] : undefined
}

export const leafName = (path: string) => path.split(PATH_SEPARATOR).slice(1).join(PATH_SEPARATOR) || path

export function splitWords(percent: number, other: string): string {
  if (percent === 0) return 'not split'
  if (percent === 50) return 'split 50/50'
  if (percent === 100) return `all on ${other}`
  return `${Math.round(percent)}% on ${other}`
}

function groupBy(charges: readonly Charge[], keyOf: (c: Charge) => string): ChargeGroup[] {
  const groups = new Map<string, Charge[]>()
  for (const c of charges) groups.set(keyOf(c), [...(groups.get(keyOf(c)) ?? []), c])
  return [...groups]
    .map(([key, charges]) => ({ key, charges }))
    .sort((a, b) => b.charges.length - a.charges.length)
}

export function sortDigest(waiting: readonly WaitingCharge[], edits: Record<string, Edit>) {
  const pick = (test: (c: WaitingCharge) => boolean): Charge[] =>
    waiting
      .filter(test)
      .map((c) => ({ ...c, saved: c.category, suggestedPercent: c.partnerPercent, ...edits[c.id] }))
  const isReady = (c: WaitingCharge) => c.category != null && c.partnerPercent != null
  const withAgent = (c: WaitingCharge) => c.note != null && !c.seen
  const question = (c: Charge) =>
    JSON.stringify([c.ownerId, c.merchant.toLowerCase(), c.saved, c.reason, c.options, c.note])

  const ready = pick(isReady)
  const noted = ready.filter((c) => c.note)
  return {
    ready,
    groups: [
      ...(noted.length ? [{ key: 'noted', charges: noted }] : []),
      ...groupBy(
        ready.filter((c) => !c.note),
        (c) => JSON.stringify([c.ownerId, c.saved, c.suggestedPercent])
      ),
    ],
    questions: groupBy(pick((c) => !isReady(c) && !withAgent(c)), question),
    withAgent: groupBy(pick((c) => !isReady(c) && withAgent(c)), question),
  }
}

const MOST_PAST = 24

export function pastSplits({ category, partnerPercent, history }: Charge) {
  const past = partnerPercent == null && history.find((h) => h.category === category)
  return past && past.count <= MOST_PAST ? past.splits : null
}

export function historyWords(charges: readonly Charge[], other: string): string | null {
  const first = charges[0]
  if (first.partnerPercent == null) {
    const past = first.history.find((h) => h.category === first.category)
    if (!past) return null
    const [most, next] = past.splits.map((s) => ({ ...s, words: splitWords(s.partnerPercent, other) }))
    return `${leafName(past.category)} here before: ${most!.count} of ${past.count} ${most!.words}${next ? `, ${next.count} ${next.words}` : ''}.`
  }

  let agree = 0
  let count = 0
  for (const c of new Map(charges.map((c) => [`${c.ownerId}:${c.merchant.toLowerCase()}`, c])).values()) {
    const past = c.history.find((h) => h.category === c.category)
    count += past?.count ?? 0
    agree += past?.splits.find((s) => s.partnerPercent === c.partnerPercent)?.count ?? 0
  }
  if (count === 0) return null
  const where = new Set(charges.map((c) => c.merchant.toLowerCase())).size === 1 ? 'here' : 'at these places'
  return `${agree} of ${plural(count, 'past charge')} ${where} went the same way.`
}
