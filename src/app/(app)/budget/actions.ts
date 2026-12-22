'use server'

import { z } from 'zod'
import { action, monthFields } from '@/server/action'
import * as budget from '@/server/budget'

const id = z.string()
const ownerId = z.string()
const label = z.string()
const amount = z.number()

export const addNode = action(
  z.object({ ownerId, parentId: z.string().nullable(), label, icon: z.string() }),
  ({ householdId }, input) => budget.addBudgetNode(householdId, input)
)

export const renameNode = action(z.object({ id, label }), ({ householdId }, input) =>
  budget.renameBudgetNode(householdId, input)
)

export const deleteNode = action(z.object({ id }), ({ householdId }, input) =>
  budget.deleteBudgetNode(householdId, input)
)

export const setNodeBudget = action(z.object({ id, ...monthFields, budget: amount }), ({ householdId }, input) =>
  budget.setNodeBudget(householdId, input)
)

export const setAnnualLimit = action(z.object({ id, annualLimit: amount.nullable() }), ({ householdId }, input) =>
  budget.setNodeAnnualLimit(householdId, input)
)

export const setContributed = action(z.object({ id, ...monthFields, amount }), ({ householdId }, input) =>
  budget.setNodeContributed(householdId, input)
)

export const setRollover = action(z.object({ id, rollsOver: z.boolean() }), ({ householdId }, input) =>
  budget.setNodeRollover(householdId, input)
)

export const setGoal = action(z.object({ id, target: amount.nullable() }), ({ householdId }, input) =>
  budget.setNodeGoal(householdId, input)
)

export const sweepUnspent = action(
  z.object({ ownerId, ...monthFields, allocations: z.array(z.object({ nodeId: id, amount })) }),
  ({ householdId }, input) => budget.sweepUnspent(householdId, input)
)

export const addIncome = action(z.object({ ownerId, label, amount }), ({ householdId }, input) =>
  budget.addIncomeSource(householdId, input)
)

export const renameIncome = action(z.object({ id, label }), ({ householdId }, input) =>
  budget.renameIncomeSource(householdId, input)
)

export const setIncomeAmount = action(z.object({ id, amount }), ({ householdId }, input) =>
  budget.setIncomeAmount(householdId, input)
)

export const removeIncome = action(z.object({ id }), ({ householdId }, input) =>
  budget.removeIncomeSource(householdId, input)
)

export const copyBudgetFrom = action(
  z.object({ fromOwnerId: ownerId, toOwnerId: ownerId, ...monthFields }),
  ({ householdId }, input) => budget.copyBudgetFrom(householdId, input)
)

export const copyBudgetFromLastMonth = action(z.object({ ownerId, ...monthFields }), ({ householdId }, input) =>
  budget.copyBudgetFromLastMonth(householdId, input)
)
