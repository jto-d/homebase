import { attempt } from '@/lib/attempt'
import { today } from '@/lib/date'
import { fmtPoints } from '@/lib/format'
import { showDone } from '@/lib/notify'
import type { PointsEdit, PointsProgram, Redemption } from '@/lib/points'
import type { ActionResult } from '@/server/action'
import { deleteRedemption, restorePointsBalance, restoreRedemption, saveRedemption, setPointsBalance } from './actions'

export interface PointsEdits {
  onBalance: (program: PointsProgram, balance: number) => Promise<string | null>
  onSave: (next: Omit<Redemption, 'id'>, old?: Redemption) => Promise<string | null>
  onDelete: (redemption: Redemption) => void
}

export function pointsEdits(
  show: (edit: PointsEdit) => void,
  save: <T>(show: () => void, fire: () => Promise<ActionResult<T>>, done?: (saved: T) => void) => void
): PointsEdits {
  return {
    async onBalance(program, balance) {
      const { error } = await attempt(setPointsBalance({ programId: program.id, balance, day: today() }))
      if (error != null) return error
      const { id: programId, savedBalance, typedOn } = program
      showDone(`${program.name}: balance is ${fmtPoints(balance)}.`, () =>
        save(
          () => show({ program }),
          () => restorePointsBalance({ programId, savedBalance, typedOn })
        )
      )
      return null
    },
    async onSave(next, old) {
      const { data, error } = await attempt(saveRedemption({ ...next, id: old?.id }))
      if (error != null) return error
      showDone(`${old ? 'Saved' : 'Logged'} ${next.what}.`, () =>
        save(
          () => show(old ? { redemption: old } : { deleted: data!.id }),
          async () => (old ? saveRedemption(old) : deleteRedemption(data!))
        )
      )
      return null
    },
    onDelete(redemption) {
      save(
        () => show({ deleted: redemption.id }),
        () => deleteRedemption({ id: redemption.id }),
        (deleted) =>
          showDone(`Deleted ${redemption.what}.`, () =>
            save(
              () => show({ redemption }),
              () => restoreRedemption(deleted)
            )
          )
      )
    },
  }
}
