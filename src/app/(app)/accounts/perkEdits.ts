import { today } from '@/lib/date'
import { fmtShortMoney } from '@/lib/format'
import { showDone } from '@/lib/notify'
import { perkName, type ListedPerk, type PerkEdit } from '@/lib/perkList'
import type { ActionResult } from '@/server/action'
import type { PerkActions } from '../UseButton'
import { markPerkUsed, setPerkSetUp, undoPerkUse } from './actions'

export interface PerkEdits extends PerkActions {
  onUndo: (useId: string) => void
}

export function perkEdits(
  meId: string,
  show: (edit: PerkEdit) => void,
  save: <T>(show: () => void, fire: () => Promise<ActionResult<T>>, done?: (saved: T) => void) => void
): PerkEdits {
  const onUndo = (useId: string) =>
    save(
      () => show({ undone: useId }),
      () => undoPerkUse({ useId })
    )

  function setUp({ card, terms }: ListedPerk, day: string | null, done?: () => void) {
    const perk = { cardId: card.id, perkKey: terms.key }
    save(
      () => show({ ...perk, setUpOn: day }),
      () => setPerkSetUp({ ...perk, day }),
      done
    )
  }

  return {
    onUndo,
    onUse(perk, amount) {
      const { card, terms } = perk
      const day = today()
      const use = { id: '', day, amount, description: null, viaAgent: false, createdByUserId: meId }
      save(
        () => show({ cardId: card.id, perkKey: terms.key, use }),
        () => markPerkUsed({ cardId: card.id, perkKey: terms.key, day, amount }),
        ({ useId }) => showDone(`${perkName(perk)}: ${amount > 0 ? fmtShortMoney(amount) : 'one'} used.`, () => onUndo(useId))
      )
    },
    onTurnOn(perk, day) {
      const said = perk.setUpOn ? 'date changed' : 'is on'
      setUp(perk, day, () => showDone(`${perkName(perk)} ${said}.`, () => setUp(perk, perk.setUpOn)))
    },
  }
}
