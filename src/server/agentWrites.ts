import { prisma } from '@/lib/prisma'
import { nodePaths, roundCents } from '@/lib/budget'
import { parseDateOnly } from '@/lib/date'
import { publicMessage, UserFacingError } from '@/lib/errors'
import { memberLabel } from '@/lib/members'
import { setNodeBudget, setNodeContributed } from './budget'
import { personOrMe } from './inbox'
import { saveNote } from './notes'
import type { Viewer } from './session'
import { createTransaction, matchCategory } from './transactions'

export async function setBudgets(
  viewer: Viewer,
  { month: input, person, items }: {
    month: string
    person?: string
    items: readonly { category: string; budget?: number; contributed?: number }[]
  }
) {
  const { householdId } = viewer
  const [year, month] = input.split('-').map(Number) as [number, number]
  const { id: ownerId } = await personOrMe(viewer, person)
  const nodes = await prisma.budgetNode.findMany({
    where: { householdId, ownerId },
    orderBy: { position: 'asc' },
    include: { months: { where: { year, month } } },
  })
  const paths = nodePaths(nodes)
  const lines = nodes.map((n) => ({ id: n.id, label: n.label, ownerId, path: paths.get(n.id)!, saved: n.months[0] }))

  const results = []
  for (const { category, budget, contributed } of items) {
    try {
      const { id, path } = matchCategory(lines, category)[0]!
      const saved = lines.find((l) => l.id === id)!.saved
      const changes: Record<string, { from: number; to: number }> = {}
      if (contributed != null) {
        await setNodeContributed(householdId, { year, month, items: [{ id, amount: contributed }] })
        changes.contributed = { from: saved?.contributed?.toNumber() ?? 0, to: roundCents(contributed) }
      }
      if (budget != null) {
        await setNodeBudget(householdId, { id, year, month, budget })
        changes.budget = { from: saved?.budget?.toNumber() ?? 0, to: roundCents(budget) }
      }
      results.push({ category: path, ok: true, ...changes })
    } catch (error) {
      results.push({ category, ok: false, error: publicMessage(error) })
    }
  }
  return results
}

export async function savePurchaseNote(
  viewer: Viewer,
  { text, date, person }: { text: string; date: string; person?: string }
) {
  const buyer = await personOrMe(viewer, person)
  const { id } = await saveNote(viewer.householdId, { text, date, ownerId: buyer.id })
  return { id, text, date, person: memberLabel(buyer) }
}

export async function addTransaction(
  viewer: Viewer,
  { merchant, date, amount, person, note }: {
    merchant: string
    date: string
    amount: number
    person?: string
    note?: string
  }
) {
  const { householdId } = viewer
  const payer = await personOrMe(viewer, person)
  const charge = { merchant: merchant.trim(), date, amount: roundCents(amount), ownerId: payer.id }

  const existing = await prisma.transaction.count({
    where: {
      householdId,
      ownerId: payer.id,
      merchant: { equals: charge.merchant, mode: 'insensitive' },
      date: parseDateOnly(date),
      amount: charge.amount,
    },
  })
  if (existing > 0) {
    throw new UserFacingError('That charge is already in Homebase. If this is a second one, add it in the app.')
  }

  const { id } = await createTransaction(householdId, { ...charge, note })
  return { id, merchant: charge.merchant, date, amount: charge.amount, payer: memberLabel(payer) }
}
