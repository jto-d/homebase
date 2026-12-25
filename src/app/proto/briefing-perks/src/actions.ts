import { get, set } from './store'

type Any = any
const ok = async (data?: Any) => ({ data })
const removed = new Map<string, Any>()

export const approve = ({ items }: Any) => {
  const ids = items.map((i: Any) => i.id)
  get().charges.forEach((c) => ids.includes(c.id) && removed.set(c.id, c))
  set({ charges: get().charges.filter((c) => !ids.includes(c.id)) })
  return ok({ done: ids, skipped: [] })
}
export const undo = ({ items }: Any) => {
  set({ charges: [...items.map((i: Any) => removed.get(i.id)), ...get().charges] })
  return ok({ skipped: [] })
}
const change = (ids: string[], edit: Any) =>
  set({ charges: get().charges.map((c) => (ids.includes(c.id) ? { ...c, ...edit } : c)) })
export const setAmount = ({ id, amount }: Any) => (change([id], { amount }), ok())
export const setNote = ({ ids, note }: Any) => (change(ids, { note: note.trim() || null }), ok())
const dropNote = (id: string) => set({ notes: get().notes.filter((n) => n.id !== id) })
export const attachNote = ({ id, chargeId }: Any) => {
  change([chargeId], { note: get().notes.find((n) => n.id === id)?.text })
  dropNote(id)
  return ok()
}
export const ruleOutCandidates = ({ id }: Any) => (dropNote(id), ok())
export const deleteNote = ({ id }: Any) => (dropNote(id), ok())
export const restoreNote = (n: Any) => (
  set({ notes: [...get().notes, { ...n, id: 'restored', candidateIds: [], ruledOutIds: [] }] }), ok()
)
export const remove = ({ id }: Any) => (set({ charges: get().charges.filter((c) => c.id !== id) }), ok())
const dropUpdate = (kind: string) => set({ updates: get().updates.filter((u) => u.kind !== kind) })
export const setContributed = () => ok()
export const setBalance = () => (dropUpdate('balance'), ok())
let cancelled: Any[] = []
export const cancel = ({ on }: Any) => {
  if (on) {
    cancelled = get().updates.filter((u) => u.kind === 'renewal')
    dropUpdate('renewal')
  } else set({ updates: [...cancelled, ...get().updates] })
  return ok()
}
export const startBankSignIn = () => ok()
export const finishBankSignIn = () => ok()
export const expectRefund = () => ok()
export const finishRefund = () => ok()
export const undoRefund = () => ok()
export const applyRefund = () => ok()
export const keepWaiting = () => ok()
export const ignoreRefund = () => ok()
