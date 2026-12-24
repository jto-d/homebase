import { prisma } from '@/lib/prisma'
import { syncBanks } from './plaid'

const EVERY = 6 * 3_600_000

async function syncEveryone(): Promise<void> {
  try {
    const households = await prisma.household.findMany({ select: { id: true } })
    const results = await Promise.allSettled(households.map(({ id }) => syncBanks(id)))
    for (const result of results) {
      if (result.status === 'rejected') console.error('Scheduled sync failed', result.reason)
    }
  } catch (error) {
    console.error('Scheduled sync failed', error)
  }
}

export function startSchedule(): void {
  void syncEveryone()
  setInterval(syncEveryone, EVERY)
}
