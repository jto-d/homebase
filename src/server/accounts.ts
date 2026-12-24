import { prisma } from '@/lib/prisma'
import { UserFacingError } from '@/lib/errors'
import type { Holding } from './plaid'
import { requireHousehold } from './session'

const RANK = { cash: 0, investment: 1, credit: 2 }

export async function getAccounts() {
  const { householdId } = await requireHousehold()
  const rows = await prisma.plaidAccount.findMany({
    where: { item: { householdId }, type: { in: ['depository', 'investment', 'credit'] }, balance: { not: null } },
    orderBy: { id: 'asc' },
    include: { item: { select: { institutionName: true, ownerId: true } } },
  })

  return rows
    .map(({ id, name, nickname, mask, type, subtype, balance, holdings: saved, item }) => {
      const holdings = (saved ?? []) as unknown as Holding[]
      const kind: keyof typeof RANK =
        type === 'credit' ? 'credit' : type === 'investment' || holdings.length > 0 ? 'investment' : 'cash'
      return { id, name: nickname || name, mask, kind, subtype, ...item, balance: balance!.toNumber(), holdings }
    })
    .sort((a, b) => RANK[a.kind] - RANK[b.kind] || Math.abs(b.balance) - Math.abs(a.balance))
}

export type Account = Awaited<ReturnType<typeof getAccounts>>[number]

export async function renameAccount(householdId: string, { id, name }: { id: string; name: string }): Promise<void> {
  const nickname = name.trim()
  if (!nickname) throw new UserFacingError('Give it a name')

  const { count } = await prisma.plaidAccount.updateMany({
    where: { id, item: { householdId } },
    data: { nickname },
  })
  if (count === 0) throw new UserFacingError('Account not found')
}
