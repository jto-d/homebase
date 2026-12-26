import { useState } from 'react'
import { toast } from 'sonner'
import type { Desk } from '@/app/(app)/briefing/BriefingView'
import { partnerShare, total, type Charge } from '@/app/(app)/briefing/digest'
import { NoteDialog } from '@/app/(app)/briefing/NoteDialog'
import { DeleteTransactionDialog } from '@/app/(app)/transactions/DeleteTransactionDialog'
import { SplitShareDialog } from '@/app/(app)/transactions/SplitShareDialog'
import { sumMoney } from '@/lib/budget'
import { plural } from '@/lib/format'
import { useHeld } from '@/lib/useHeld'
import { alex, iconOf, PATHS, sam } from './sample'

export function DemoDesk({
  charges: initial,
  solo = false,
  children,
}: {
  charges: Charge[]
  solo?: boolean
  children: (desk: Desk, charges: Charge[]) => React.ReactNode
}) {
  const [charges, setCharges] = useState(initial)
  const [splitFor, setSplitFor] = useState<Parameters<Desk['customSplit']>[0] | null>(null)
  const [noteFor, setNoteFor] = useState<Charge[] | null>(null)
  const [deleting, setDeleting] = useState<Charge | null>(null)

  const [toSplit, doneSplitting] = useHeld(splitFor)
  const [toNote, doneNoting] = useHeld(noteFor)
  const [toDelete, doneDeleting] = useHeld(deleting)

  const change = (changed: Charge[], edit: Partial<Charge>) =>
    setCharges((prev) => prev.map((c) => (changed.some((x) => x.id === c.id) ? { ...c, ...edit } : c)))

  const desk: Desk = {
    solo,
    other: () => sam.name,
    paths: () => PATHS,
    icon: (c) => iconOf(c.category),
    approve: (approved) => toast(`Approved ${plural(approved.length, 'charge')}. Nothing was saved, this is a sample.`),
    edit: change,
    customSplit: setSplitFor,
    tell: setNoteFor,
    setAmount: (c, amount) => change([c], { amount, originalAmount: amount === c.originalAmount ? null : (c.originalAmount ?? c.amount) }),
    expectRefund: () => toast('Nothing was saved, this is a sample.'),
    remove: setDeleting,
  }

  return (
    <>
      {children(desk, charges)}
      {toSplit && (
        <SplitShareDialog
          open={splitFor != null}
          onExited={doneSplitting}
          onClose={() => setSplitFor(null)}
          merchant={toSplit.charges.length === 1 ? toSplit.charges[0]!.merchant : plural(toSplit.charges.length, 'charge')}
          amount={total(toSplit.charges)}
          payer={alex}
          counterparty={sam}
          initialCounterpartyAmount={
            toSplit.charges[0]!.partnerPercent == null ? null : sumMoney(toSplit.charges, partnerShare)
          }
          submitLabel={toSplit.files ? 'Approve with this split' : 'Save'}
          unsplitLabel={toSplit.files ? 'Approve, not split' : 'Not split'}
          onSubmit={async (dollars) => {
            toSplit.onPick((dollars / total(toSplit.charges)) * 100)
            return null
          }}
        />
      )}
      {toNote && (
        <NoteDialog
          open={noteFor != null}
          onExited={doneNoting}
          charges={toNote}
          onClose={() => setNoteFor(null)}
          onSubmit={async (note) => {
            change(toNote, { note: note.trim() || null })
            return null
          }}
        />
      )}
      {toDelete && (
        <DeleteTransactionDialog
          open={deleting != null}
          onExited={doneDeleting}
          merchant={toDelete.merchant}
          amount={toDelete.amount}
          onClose={() => setDeleting(null)}
          onConfirm={() => toast('Nothing was deleted, this is a sample.')}
        />
      )}
    </>
  )
}
