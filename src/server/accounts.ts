import { prisma } from '@/lib/prisma'
import { accountKind, signedBalance, type AccountKind, type AccountType } from '@/lib/accountTypes'
import { UserFacingError } from '@/lib/errors'
import { COUNTED_BANK_TYPES, saveBalances } from './balances'
import { assertMember } from './household'
import type { Holding } from './plaid'
import { requireHousehold } from './session'

const RANK: Record<AccountKind, number> = { cash: 0, investment: 1, credit: 2 }

export interface Account {
  id: string
  name: string
  mask: string | null
  kind: AccountKind
  subtype: string | null
  institutionName: string | null
  bankId: string | null
  ownerId: string | null
  balance: number
  holdings: Holding[]
  typedAt: string | null
}

export async function getAccounts(): Promise<Account[]> {
  const { householdId } = await requireHousehold()
  const [linked, manual] = await Promise.all([
    prisma.plaidAccount.findMany({
      where: { item: { householdId }, type: { in: COUNTED_BANK_TYPES }, balance: { not: null } },
      orderBy: { id: 'asc' },
      include: { item: { select: { id: true, institutionName: true, ownerId: true } } },
    }),
    prisma.manualAccount.findMany({ where: { householdId }, orderBy: { id: 'asc' } }),
  ])

  const accounts: Account[] = [
    ...linked.map(({ id, name, nickname, mask, type, subtype, balance, holdings: saved, item }) => {
      const holdings = (saved ?? []) as unknown as Holding[]
      const kind: AccountKind =
        type === 'credit' ? 'credit' : type === 'investment' || holdings.length > 0 ? 'investment' : 'cash'
      return {
        id,
        name: nickname || name,
        mask,
        kind,
        subtype,
        institutionName: item.institutionName,
        bankId: item.id,
        ownerId: item.ownerId,
        balance: balance!.toNumber(),
        holdings,
        typedAt: null,
      }
    }),
    ...manual.map(({ id, name, type, ownerId, balance, balanceAt }) => ({
      id,
      name,
      mask: null,
      kind: accountKind(type),
      subtype: type,
      institutionName: null,
      bankId: null,
      ownerId,
      balance: balance.toNumber(),
      holdings: [],
      typedAt: balanceAt.toISOString(),
    })),
  ]
  return accounts.sort((a, b) => RANK[a.kind] - RANK[b.kind] || Math.abs(b.balance) - Math.abs(a.balance))
}

export async function renameAccount(householdId: string, { id, name }: { id: string; name: string }): Promise<void> {
  const typed = name.trim()
  if (!typed) throw new UserFacingError('Give it a name')

  const [linked, manual] = await prisma.$transaction([
    prisma.plaidAccount.updateMany({ where: { id, item: { householdId } }, data: { nickname: typed } }),
    prisma.manualAccount.updateMany({ where: { id, householdId }, data: { name: typed } }),
  ])
  if (linked.count + manual.count === 0) throw new UserFacingError('Account not found')
}

export async function addManualAccount(
  householdId: string,
  { name, type, amount, ownerId }: { name: string; type: AccountType; amount: number; ownerId: string | null }
): Promise<void> {
  const typed = name.trim()
  if (!typed) throw new UserFacingError('Give it a name')
  if (ownerId) await assertMember(householdId, ownerId)

  await prisma.$transaction(async (tx) => {
    await tx.manualAccount.create({
      data: { householdId, ownerId, name: typed, type, balance: signedBalance(type, amount) },
    })
    await saveBalances(tx, householdId)
  })
}

export async function setManualBalance(householdId: string, { id, amount }: { id: string; amount: number }): Promise<void> {
  const account = await prisma.manualAccount.findFirst({ where: { id, householdId }, select: { type: true } })
  if (!account) throw new UserFacingError('Account not found')

  await prisma.$transaction(async (tx) => {
    await tx.manualAccount.update({
      where: { id },
      data: { balance: signedBalance(account.type, amount), balanceAt: new Date() },
    })
    await saveBalances(tx, householdId)
  })
}

export async function deleteManualAccount(householdId: string, id: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.manualAccount.deleteMany({ where: { id, householdId } })
    if (count === 0) throw new UserFacingError('Account not found')
    await saveBalances(tx, householdId)
  })
}
