import { prisma } from '@/lib/prisma'
import { sumMoney } from '@/lib/budget'
import { addMonths, budgetStartOf, dayOf, isoDay, monthOf, monthOrdinal, monthRange, possibleToday, type MonthSel } from '@/lib/date'
import { CLOSE_UNTIL_DAY, FACT_MONTHS, updatesFor, type Facts, type Update } from '@/lib/updates'
import { readMonth } from './budget'
import { subscriptionData } from './subscriptions'

export type Updates = Record<string, Record<string, Update[]>>

export async function financialUpdates(householdId: string, memberIds: readonly string[]): Promise<Updates> {
  const days = possibleToday()
  const [first, last] = [monthOf(days[0]!), monthOf(days.at(-1)!)]
  const { gte } = monthRange(addMonths(first, 1 - FACT_MONTHS))

  const household = await prisma.household.findUniqueOrThrow({
    where: { id: householdId },
    select: { budgetStartYear: true, budgetStartMonth: true },
  })
  const start = budgetStartOf(household)
  const closing = days.some((day) => dayOf(day) <= CLOSE_UNTIL_DAY)
  const months: MonthSel[] = []
  for (let m = closing ? addMonths(first, -1) : first; monthOrdinal(m) <= monthOrdinal(last); m = addMonths(m, 1)) {
    if (!start || monthOrdinal(m) >= monthOrdinal(start)) months.push(m)
  }

  const [charges, accounts, subscriptions, budgets] = await Promise.all([
    prisma.transaction.findMany({
      where: { householdId, date: { gte } },
      select: {
        merchant: true,
        date: true,
        amount: true,
        refund: true,
        ownerId: true,
        shared: true,
        splits: { select: { budgetId: true, amount: true, budget: { select: { ownerId: true } } } },
      },
    }),
    prisma.manualAccount.findMany({ where: { householdId }, orderBy: [{ balanceAt: 'asc' }, { id: 'asc' }] }),
    subscriptionData(householdId),
    Promise.all(
      memberIds.map((ownerId) =>
        Promise.all(
          months.map(async (month) => {
            const { nodes, income, uncategorized, splitUndecided } = await readMonth(householdId, { ...month, ownerId })
            const waiting = {
              count: uncategorized.count + splitUndecided.count,
              total: sumMoney([uncategorized, splitUndecided], (w) => w.total),
            }
            return { ...month, nodes, income, waiting }
          })
        )
      )
    ),
  ])

  const paired = memberIds.length > 1
  const factsOf = (ownerId: string, i: number): Facts => ({
    ownerId,
    subscriptions,
    months: budgets[i]!,
    spending: charges.flatMap(({ merchant, date, shared, splits }) =>
      paired && shared == null
        ? []
        : splits
            .filter((s) => s.budget.ownerId === ownerId && s.amount.gt(0))
            .map(({ budgetId, amount }) => ({ day: isoDay(date), merchant, budgetId, amount: amount.toNumber() }))
    ),
    payments: charges
      .filter((c) => c.ownerId === ownerId || c.ownerId == null)
      .map(({ merchant, date, amount, refund }) => ({ day: isoDay(date), merchant, amount: amount.plus(refund).toNumber() })),
    accounts: accounts
      .filter((a) => a.ownerId === ownerId || a.ownerId == null)
      .map(({ id, name, balance, balanceAt }) => ({ id, name, balance: balance.toNumber(), checked: isoDay(balanceAt) })),
  })

  const facts = memberIds.map((ownerId, i) => [ownerId, factsOf(ownerId, i)] as const)
  return Object.fromEntries(
    days.map((day) => [day, Object.fromEntries(facts.map(([ownerId, f]) => [ownerId, updatesFor(f, day)]))])
  )
}
