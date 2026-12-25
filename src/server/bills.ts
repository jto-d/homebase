import { prisma } from '@/lib/prisma'
import { shareCents, sumMoney, toCents } from '@/lib/budget'
import { assertPastDay, monthOf, monthRange, parseDateOnly, shiftMonths } from '@/lib/date'
import { UserFacingError } from '@/lib/errors'
import { fmtMoney } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { fileableLeaves } from './budget'
import { lockHousehold, membersOf } from './household'
import { personOrMe } from './inbox'
import type { Viewer } from './session'
import { matchCategory, splitsFor } from './transactions'

const BANK_HISTORY_MONTHS = 6

export interface BillInput {
  company: string
  date: string
  total: number
  lines: readonly { name: string; category: string; amount: number }[]
  partnerPercent?: number
  person?: string
  another: boolean
}

export async function saveBill(viewer: Viewer, { company, date, total, lines, partnerPercent, person, another }: BillInput) {
  const { householdId, userId } = viewer
  assertPastDay(date)
  const sum = sumMoney(lines, (l) => l.amount)
  if (toCents(sum) !== toCents(total)) {
    throw new UserFacingError(`The lines add up to ${fmtMoney(sum)}, but the total is ${fmtMoney(total)}. Read the bill again.`)
  }
  if ((await membersOf(householdId)).length < 2) {
    throw new UserFacingError('Saving a bill needs two people in the household. Use add_transaction for each line instead.')
  }

  const [payer, leaves] = await Promise.all([personOrMe(viewer, person), fileableLeaves(householdId)])
  const payable = leaves.filter((l) => l.ownerId === payer.id)
  const charges = lines.map(({ name, category, amount }) => {
    const { path } = matchCategory(payable, category)[0]
    if (partnerPercent != null) splitsFor(leaves, payer.id, amount, path, shareCents(amount, partnerPercent))
    return { name, path, amount, splits: splitsFor(leaves, payer.id, amount, path, null) }
  })
  const lineIds = leaves.filter((l) => charges.some((c) => c.path === l.path)).map((l) => l.id)

  const ids = await prisma.$transaction(async (tx) => {
    await lockHousehold(tx, householdId)
    const reported = await tx.transaction.findFirst({
      where: {
        householdId,
        plaidTransactionId: { not: null },
        merchant: { contains: company, mode: 'insensitive' },
        date: { gte: parseDateOnly(shiftMonths(date, -BANK_HISTORY_MONTHS)) },
      },
      select: { merchant: true },
    })
    if (reported) {
      throw new UserFacingError(`The bank already reports charges from ${reported.merchant}, so saving this bill would count it twice`)
    }

    const saved = await tx.transaction.findMany({
      where: {
        householdId,
        plaidTransactionId: null,
        date: monthRange(monthOf(date)),
        OR: [
          { splits: { some: { budgetId: { in: lineIds } } } },
          ...charges.map((c) => ({ merchant: { equals: c.name, mode: 'insensitive' as const } })),
        ],
      },
      select: { merchant: true, amount: true },
    })
    if (saved.length > 0 && !another) {
      const found = saved.map((s) => `${s.merchant} ${fmtMoney(s.amount.toNumber())}`).join(', ')
      throw new UserFacingError(
        `That month already has ${found}. If this is the same bill, it is saved and there is nothing to do. If the person says it is a different one, set another.`
      )
    }

    const created = []
    for (const { name, amount, splits } of charges) {
      const { id } = await tx.transaction.create({
        data: {
          householdId,
          ownerId: payer.id,
          merchant: name,
          date: parseDateOnly(date),
          amount,
          splits: { create: splits },
          proposal: { create: { partnerPercent: partnerPercent ?? null, reason: `From the ${company} bill for ${fmtMoney(total)}.` } },
        },
        select: { id: true },
      })
      created.push(id)
    }
    await tx.user.update({ where: { id: userId }, data: { agentRanAt: new Date() } })
    return created
  })

  return {
    company,
    date,
    total,
    payer: memberLabel(payer),
    partnerPercent: partnerPercent ?? null,
    lines: charges.map(({ name, path, amount }, i) => ({ id: ids[i], name, category: path, amount })),
  }
}
