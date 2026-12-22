import { builder } from '../builder'
import { requireAuth } from '../context'
import { prisma } from '@/lib/prisma'
import {
  addBudgetNode,
  renameBudgetNode,
  deleteBudgetNode,
  setNodeBudget,
  setNodeAnnualLimit,
  setNodeGoal,
  setNodeContributed,
  setNodeSavings,
  setNodeRollover,
  sweepUnspent,
  addIncomeSource,
  renameIncomeSource,
  setIncomeAmount,
  removeIncomeSource,
  copyBudgetFrom,
  copyBudgetFromLastMonth,
} from '@/server/budget'
import { setBudgetStart } from '@/server/household'
import {
  createTransaction,
  updateTransaction,
  setTransactionSplits,
  setTransactionCategory,
  setTransactionShared,
  setTransactionSplitAmount,
  deleteTransaction,
} from '@/server/transactions'

const TransactionSplitInput = builder.inputType('TransactionSplitInput', {
  fields: (t) => ({
    budgetId: t.string({ required: true }),
    amount: t.float({ required: true }),
  }),
})

const SweepAllocationInput = builder.inputType('SweepAllocationInput', {
  fields: (t) => ({
    nodeId: t.string({ required: true }),
    amount: t.float({ required: true }),
  }),
})

// Thin adapters: the rules live in src/server/, next to the reads.
builder.mutationFields((t) => ({
  addBudgetNode: t.boolean({
    args: {
      ownerId: t.arg.string({ required: true }),
      parentId: t.arg.string({ description: 'Omit for a top-level group.' }),
      label: t.arg.string({ required: true }),
      icon: t.arg.string({ required: true }),
    },
    resolve: async (_root, args, ctx) => {
      await addBudgetNode(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  renameBudgetNode: t.boolean({
    args: { id: t.arg.string({ required: true }), label: t.arg.string({ required: true }) },
    resolve: async (_root, args, ctx) => {
      await renameBudgetNode(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  deleteBudgetNode: t.boolean({
    args: { id: t.arg.string({ required: true }) },
    resolve: async (_root, args, ctx) => {
      await deleteBudgetNode(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  setNodeBudget: t.boolean({
    args: {
      id: t.arg.string({ required: true }),
      year: t.arg.int({ required: true }),
      month: t.arg.int({ required: true, description: '1-based: 1 = January.' }),
      budget: t.arg.float({ required: true }),
    },
    resolve: async (_root, args, ctx) => {
      await setNodeBudget(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  setNodeAnnualLimit: t.boolean({
    args: { id: t.arg.string({ required: true }), annualLimit: t.arg.float() },
    resolve: async (_root, args, ctx) => {
      await setNodeAnnualLimit(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  setNodeGoal: t.boolean({
    args: { id: t.arg.string({ required: true }), target: t.arg.float() },
    resolve: async (_root, args, ctx) => {
      await setNodeGoal(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  setNodeContributed: t.boolean({
    args: {
      id: t.arg.string({ required: true }),
      year: t.arg.int({ required: true }),
      month: t.arg.int({ required: true, description: '1-based: 1 = January.' }),
      amount: t.arg.float({ required: true }),
    },
    resolve: async (_root, args, ctx) => {
      await setNodeContributed(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  setNodeSavings: t.boolean({
    args: { id: t.arg.string({ required: true }), isSavings: t.arg.boolean({ required: true }) },
    resolve: async (_root, args, ctx) => {
      await setNodeSavings(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  setNodeRollover: t.boolean({
    args: { id: t.arg.string({ required: true }), rollsOver: t.arg.boolean({ required: true }) },
    resolve: async (_root, args, ctx) => {
      await setNodeRollover(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  sweepUnspent: t.boolean({
    args: {
      ownerId: t.arg.string({ required: true }),
      year: t.arg.int({ required: true }),
      month: t.arg.int({ required: true, description: '1-based: 1 = January.' }),
      allocations: t.arg({ type: [SweepAllocationInput], required: true }),
    },
    resolve: async (_root, args, ctx) => {
      await sweepUnspent(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  addIncomeSource: t.boolean({
    args: {
      ownerId: t.arg.string({ required: true }),
      label: t.arg.string({ required: true }),
      amount: t.arg.float({ required: true }),
    },
    resolve: async (_root, args, ctx) => {
      await addIncomeSource(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  renameIncomeSource: t.boolean({
    args: { id: t.arg.string({ required: true }), label: t.arg.string({ required: true }) },
    resolve: async (_root, args, ctx) => {
      await renameIncomeSource(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  setIncomeAmount: t.boolean({
    args: { id: t.arg.string({ required: true }), amount: t.arg.float({ required: true }) },
    resolve: async (_root, args, ctx) => {
      await setIncomeAmount(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  removeIncomeSource: t.boolean({
    args: { id: t.arg.string({ required: true }) },
    resolve: async (_root, args, ctx) => {
      await removeIncomeSource(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  setBudgetStart: t.boolean({
    args: {
      year: t.arg.int({ required: true }),
      month: t.arg.int({ required: true, description: '1-based: 1 = January.' }),
    },
    resolve: async (_root, args, ctx) => {
      await setBudgetStart(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  copyBudgetFrom: t.boolean({
    args: {
      fromOwnerId: t.arg.string({ required: true }),
      toOwnerId: t.arg.string({ required: true }),
      year: t.arg.int({ required: true }),
      month: t.arg.int({ required: true, description: '1-based: 1 = January.' }),
    },
    resolve: async (_root, args, ctx) => {
      await copyBudgetFrom(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  copyBudgetFromLastMonth: t.boolean({
    args: {
      ownerId: t.arg.string({ required: true }),
      year: t.arg.int({ required: true }),
      month: t.arg.int({ required: true, description: '1-based: 1 = January. The month you are on.' }),
    },
    resolve: async (_root, args, ctx) => {
      await copyBudgetFromLastMonth(requireAuth(ctx).householdId, args)
      return true
    },
  }),

  createTransaction: t.prismaField({
    type: 'Transaction',
    args: {
      merchant: t.arg.string({ required: true }),
      date: t.arg.string({ required: true, description: 'YYYY-MM-DD.' }),
      amount: t.arg.float({ required: true }),
      ownerId: t.arg.string({ description: 'Who paid. Omit for a joint account.' }),
      note: t.arg.string(),
      budgetId: t.arg.string({
        description: 'Shortcut for the common case: files the whole amount to one budget.',
      }),
    },
    resolve: async (query, _root, args, ctx) => {
      const { id } = await createTransaction(requireAuth(ctx).householdId, args)
      return prisma.transaction.findUniqueOrThrow({ ...query, where: { id } })
    },
  }),

  updateTransaction: t.prismaField({
    type: 'Transaction',
    args: {
      id: t.arg.string({ required: true }),
      merchant: t.arg.string(),
      date: t.arg.string({ description: 'YYYY-MM-DD.' }),
      amount: t.arg.float(),
      note: t.arg.string(),
      ownerId: t.arg.string({ description: 'Who paid. Pass null to mark it joint.' }),
    },
    resolve: async (query, _root, args, ctx) => {
      const { id } = await updateTransaction(requireAuth(ctx).householdId, args)
      return prisma.transaction.findUniqueOrThrow({ ...query, where: { id } })
    },
  }),

  setTransactionSplits: t.prismaField({
    type: 'Transaction',
    args: {
      transactionId: t.arg.string({ required: true }),
      splits: t.arg({ type: [TransactionSplitInput], required: true }),
    },
    resolve: async (query, _root, args, ctx) => {
      const { id } = await setTransactionSplits(requireAuth(ctx).householdId, args)
      return prisma.transaction.findUniqueOrThrow({ ...query, where: { id } })
    },
  }),

  setTransactionCategory: t.boolean({
    args: {
      id: t.arg.string({ required: true }),
      path: t.arg.string({ description: 'A budgetLeaves path, e.g. "Food › Groceries". Omit to clear.' }),
    },
    resolve: async (_root, args, ctx) => {
      await setTransactionCategory(requireAuth(ctx), args)
      return true
    },
  }),

  setTransactionShared: t.boolean({
    args: {
      id: t.arg.string({ required: true }),
      shared: t.arg.boolean({ description: 'true = split 50/50, false = all on the payer, omit = undecided.' }),
    },
    resolve: async (_root, args, ctx) => {
      await setTransactionShared(requireAuth(ctx), args)
      return true
    },
  }),

  setTransactionSplitAmount: t.boolean({
    args: {
      id: t.arg.string({ required: true }),
      partnerAmount: t.arg.float({ required: true }),
    },
    resolve: async (_root, args, ctx) => {
      await setTransactionSplitAmount(requireAuth(ctx), args)
      return true
    },
  }),

  deleteTransaction: t.boolean({
    args: { id: t.arg.string({ required: true }) },
    resolve: async (_root, args, ctx) => {
      await deleteTransaction(requireAuth(ctx).householdId, args)
      return true
    },
  }),
}))
