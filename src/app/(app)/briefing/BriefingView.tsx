'use client'

import { useEffect, useOptimistic, useRef, useState, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import AccountBalanceIcon from '@mui/icons-material/AccountBalanceOutlined'
import { LinkBankDialog } from '@/components/LinkBankDialog'
import type { Member } from '@/components/MemberAvatar'
import { ExitList, ListRow, Row, Stack, SurfaceCard } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { sumMoney } from '@/lib/budget'
import { daysAgo, today } from '@/lib/date'
import { fmtDay, fmtDollars, fmtMoney, fmtShortMoney, plural, whenRan } from '@/lib/format'
import { firstName } from '@/lib/members'
import { clearError, showDone, showError } from '@/lib/notify'
import { perkName } from '@/lib/perkList'
import { focusOutline, tabularNums } from '@/lib/sx'
import type { ExpiringCredit, UpdateOf } from '@/lib/updates'
import { useHeld } from '@/lib/useHeld'
import type { ActionResult } from '@/server/action'
import type { Digest, Undo } from '@/server/briefing'
import type { WaitingNote } from '@/server/notes'
import type { ArrivedRefund, ExpectedRefund, RefundChange } from '@/server/refunds'
import { markPerkUsed, undoPerkUse } from '../accounts/actions'
import { BankStatus } from '../BankStatus'
import { useHousehold } from '../HouseholdContext'
import { PageColumn } from '../PageColumn'
import { PageHeader } from '../PageHeader'
import { PersonSwitch } from '../PersonSwitch'
import { cancel } from '../subscriptions/actions'
import { createLinkToken, expectRefund, finishRefund, linkBank, undoRefund } from '../transactions/actions'
import { DeleteTransactionDialog } from '../transactions/DeleteTransactionDialog'
import { RefundDialog } from '../transactions/RefundDialog'
import { SplitShareDialog } from '../transactions/SplitShareDialog'
import * as actions from './actions'
import { BriefingGroup } from './BriefingGroup'
import { BriefingQuestion } from './BriefingQuestion'
import { partnerShare, sortDigest, total, type Charge, type Edit } from './digest'
import { NoteDialog } from './NoteDialog'
import { NoteQuestion } from './NoteQuestion'
import { ShareBar } from './pictures/ShareBar'
import { RefundArrived } from './RefundArrived'
import { RefundLate } from './RefundLate'
import { RefundWaiting } from './RefundWaiting'
import { UpdateList } from './updates/UpdateList'

const LATE_DAYS = 30

interface CustomSplit {
  charges: Charge[]
  files: boolean
  onPick: (percent: number) => void
}

export interface Desk {
  solo: boolean
  other: (charge: Charge) => string
  paths: (charge: Charge) => string[]
  icon: (charge: Charge) => string | undefined
  approve: (charges: Charge[]) => void
  edit: (charges: Charge[], edit: Edit) => void
  customSplit: (split: CustomSplit) => void
  tell: (charges: Charge[]) => void
  setAmount: (charge: Charge, amount: number) => void
  expectRefund: (charge: Charge) => void
  remove: (charge: Charge) => void
}

export function BriefingView({ data }: { data: Digest }) {
  const { me, partner, members, waitingCount, banks } = useHousehold()
  const router = useRouter()
  const loadedCount = data.charges.filter((c) => c.ownerId === me.id || c.ownerId === null).length
  useEffect(() => {
    if (loadedCount !== waitingCount) router.refresh()
  }, [loadedCount, waitingCount, router])
  const asked = useSearchParams().get('ownerId')
  const person = members.find((m) => m.id === asked)?.id ?? me.id
  const [cameEmpty] = useState(data.charges.length === 0)
  const [linkOpen, setLinkOpen] = useState(false)
  const [edits, setEdits] = useState<Record<string, Edit>>({})
  const [deleting, setDeleting] = useState<Charge | null>(null)
  const [noteFor, setNoteFor] = useState<Charge[] | null>(null)
  const [splitFor, setSplitFor] = useState<CustomSplit | null>(null)
  const [refundFor, setRefundFor] = useState<Charge | null>(null)
  const [toDelete, doneDeleting] = useHeld(deleting)
  const [toNote, doneNoting] = useHeld(noteFor)
  const [toSplit, doneSplitting] = useHeld(splitFor)
  const [toRefund, doneRefunding] = useHeld(refundFor)
  const [, startTransition] = useTransition()
  const [gone, hide] = useOptimistic<string[], string[]>([], (prev, ids) => [...prev, ...ids])
  const [amounts, showAmount] = useOptimistic<Record<string, number>, Record<string, number>>({}, (prev, edit) => ({
    ...prev,
    ...edit,
  }))
  const headline = useRef<HTMLHeadingElement>(null)

  const waiting = data.charges
    .filter((c) => !gone.includes(c.id))
    .map((c) => ({ ...c, amount: amounts[c.id] ?? c.amount }))
  const theirs = (id: string) => waiting.filter((c) => c.ownerId === id || c.ownerId === null)
  const asks = data.notes
    .filter((n) => !gone.includes(n.id))
    .map((note) => ({ note, charges: waiting.filter((c) => note.candidateIds.includes(c.id)) }))
  const held = new Set(data.notes.flatMap((n) => n.candidateIds))
  const { ready, groups, questions, withAgent } = sortDigest(
    theirs(person).filter((c) => !held.has(c.id)),
    edits
  )
  const noteQuestions = asks.filter(
    ({ note, charges }) =>
      charges.length > 0 && (note.ownerId === person || charges.some((c) => c.ownerId === person || c.ownerId === null))
  )
  const waitingNotes = asks.filter((a) => a.charges.length === 0 && a.note.ownerId === person).map((a) => a.note)
  const updates = (data.updates[today()]?.[person] ?? []).filter((u) => !gone.includes(u.id))
  const isTheirs = (r: { id: string; ownerId: string | null }) =>
    !gone.includes(r.id) && (r.ownerId === person || r.ownerId === null)
  const arrived = data.refunds.arrived.filter(isTheirs)
  const awaited = data.refunds.waiting.filter(isTheirs)
  const lateRefunds = awaited.filter((c) => daysAgo(c.since!) >= LATE_DAYS)
  const waitingRefunds = awaited.filter((c) => !lateRefunds.includes(c))
  const questionCount =
    questions.length + noteQuestions.length + lateRefunds.length + arrived.filter((r) => !r.sure).length
  const hasNews = updates.length + arrived.length + lateRefunds.length > 0

  const nameOf = (member: Member) => (member.id === me.id ? 'you' : firstName(member))
  const payerOf = (c: Charge) => members.find((m) => m.id === c.ownerId) ?? me
  const otherOf = (c: Charge) => (payerOf(c).id === me.id ? partner : me) ?? me

  async function send<T>(sent: Promise<ActionResult<T>>) {
    const result = await attempt(sent)
    if (result.error) showError(result.error)
    else clearError()
    return result.data
  }

  function keepFocus() {
    const articles = [...document.querySelectorAll('article')]
    const at = articles.findIndex((el) => el.contains(document.activeElement))
    const places = at < 0 ? [] : articles.slice(at)
    requestAnimationFrame(() => {
      const stays = places.find((el) => el.isConnected && !el.closest('[inert]'))
      const target = stays ?? headline.current
      target?.focus({ preventScroll: true })
    })
  }

  const desk: Desk = {
    solo: partner == null,
    other: (c) => nameOf(otherOf(c)),
    paths: (c) => data.leaves.filter((l) => l.ownerId === payerOf(c).id).map((l) => l.path),
    icon: (c) => data.leaves.find((l) => l.ownerId === payerOf(c).id && l.path === c.category)?.icon,
    approve: (charges) => {
      const items = charges.map((c) => ({
        id: c.id,
        amount: c.amount,
        category: c.category!,
        partnerAmount: partnerShare(c),
        note: c.note,
      }))
      const saved = new Map(charges.map((c) => [c.id, c.saved]))
      keepFocus()
      startTransition(async () => {
        hide(items.map((i) => i.id))
        const result = await send(actions.approve({ items }))
        if (!result) return
        const done = items
          .filter((i) => result.done.includes(i.id))
          .map(({ id, note, ...approved }) => ({ id, category: saved.get(id) ?? null, approved }))
        const message = [
          done.length > 0 ? `Approved ${plural(done.length, 'charge')}.` : null,
          result.skipped.length > 0
            ? `Skipped ${plural(result.skipped.length, 'charge')} already approved or changed since you loaded this.`
            : null,
        ]
        showDone(message.filter(Boolean).join(' '), done.length > 0 ? () => undo(done) : undefined)
      })
    },
    edit: (charges, edit) =>
      setEdits((prev) => ({ ...prev, ...Object.fromEntries(charges.map((c) => [c.id, { ...prev[c.id], ...edit }])) })),
    customSplit: setSplitFor,
    tell: setNoteFor,
    setAmount: ({ id }, amount) =>
      startTransition(async () => {
        showAmount({ [id]: amount })
        await send(actions.setAmount({ id, amount }))
      }),
    expectRefund: setRefundFor,
    remove: setDeleting,
  }

  function remove({ id }: Charge) {
    requestAnimationFrame(() => headline.current?.focus({ preventScroll: true }))
    startTransition(async () => {
      hide([id])
      await send(actions.remove({ id }))
    })
  }

  function showRefund(message: string, change: RefundChange, refundId?: string) {
    showDone(message, () =>
      startTransition(async () => {
        await send(undoRefund({ ...change, refundId }))
      })
    )
  }

  function changeRefund(id: string, run: () => Promise<ActionResult<RefundChange>>, message: string, refundId?: string) {
    keepFocus()
    startTransition(async () => {
      hide([id])
      const change = await send(run())
      if (change) showRefund(message, change, refundId)
    })
  }

  const applyRefund = ({ id, merchant }: ArrivedRefund, chargeId: string) =>
    changeRefund(id, () => actions.applyRefund({ id, chargeId }), `Applied the ${merchant} refund.`, id)

  const finish = ({ id, merchant }: ExpectedRefund, arrived: boolean) =>
    changeRefund(
      id,
      () => finishRefund({ id, arrived }),
      arrived ? `Marked the ${merchant} refund as arrived.` : `${merchant} counts again.`
    )

  const keepWaiting = ({ id, merchant }: ExpectedRefund) =>
    changeRefund(id, () => actions.keepWaiting({ id }), `Still waiting on ${merchant}.`)

  function ignoreRefund({ id, merchant }: ArrivedRefund) {
    keepFocus()
    startTransition(async () => {
      hide([id])
      const result = await attempt(actions.ignoreRefund({ id, ignored: true }))
      if (result.error) return showError(result.error)
      clearError()
      showDone(`Left the ${merchant} refund out.`, () =>
        startTransition(async () => {
          await send(actions.ignoreRefund({ id, ignored: false }))
        })
      )
    })
  }

  function answerNote({ id }: WaitingNote, answer: () => Promise<ActionResult<void>>) {
    keepFocus()
    startTransition(async () => {
      hide([id])
      await send(answer())
    })
  }

  function deleteNote({ id, text, date, ownerId }: WaitingNote) {
    keepFocus()
    startTransition(async () => {
      hide([id])
      const result = await attempt(actions.deleteNote({ id }))
      if (result.error) return showError(result.error)
      clearError()
      showDone('Deleted the note.', () =>
        startTransition(async () => {
          await send(actions.restoreNote({ text, date, ownerId }))
        })
      )
    })
  }

  function saveMoves({ id, month, moves }: UpdateOf<'close'>, field: 'before' | 'after', done?: () => void) {
    startTransition(async () => {
      if (field === 'after') hide([id])
      const items = moves.map((m) => ({ id: m.id, amount: m[field] }))
      const result = await attempt(actions.setContributed({ ...month, items }))
      if (result.error) return showError(result.error)
      clearError()
      done?.()
    })
  }

  function markMoved(update: UpdateOf<'close'>) {
    keepFocus()
    saveMoves(update, 'after', () =>
      showDone(`Marked ${fmtDollars(update.toMove)} as moved.`, () => saveMoves(update, 'before'))
    )
  }

  function saveBalance({ id, accountId, name }: UpdateOf<'balance'>, amount: number) {
    keepFocus()
    startTransition(async () => {
      hide([id])
      const result = await attempt(actions.setBalance({ id: accountId, amount }))
      if (result.error) return showError(result.error)
      clearError()
      showDone(`Checked the ${name} balance.`)
    })
  }

  function markCancelled({ id, subscriptionId, name }: UpdateOf<'renewal'>) {
    keepFocus()
    startTransition(async () => {
      hide([id])
      const result = await attempt(cancel({ id: subscriptionId, on: today() }))
      if (result.error) return showError(result.error)
      clearError()
      showDone(`Marked ${name} as cancelled.`, () =>
        startTransition(async () => {
          await send(cancel({ id: subscriptionId, on: null }))
        })
      )
    })
  }

  function markUsed({ id }: UpdateOf<'credits'>, { cardId, terms, left }: ExpiringCredit, amount: number) {
    if (amount === left) keepFocus()
    startTransition(async () => {
      if (amount === left) hide([id])
      const used = await send(markPerkUsed({ cardId, perkKey: terms.key, day: today(), amount }))
      if (!used) return
      showDone(`${perkName({ terms })}: ${fmtShortMoney(amount)} used.`, () =>
        startTransition(async () => {
          await send(undoPerkUse({ useId: used.useId }))
        })
      )
    })
  }

  function undo(items: Undo[]) {
    startTransition(async () => {
      const result = await send(actions.undo({ items }))
      if (result?.skipped.length) {
        showError(`${plural(result.skipped.length, 'charge')} changed after you approved, so undo skipped ${result.skipped.length === 1 ? 'it' : 'them'}.`)
      }
    })
  }

  const owedToMe = sumMoney(
    ready.filter((c) => c.ownerId),
    (c) => (c.ownerId === me.id ? partnerShare(c) : -partnerShare(c))
  )
  const owed =
    partner == null || owedToMe === 0
      ? null
      : owedToMe > 0
        ? `${nameOf(partner)} owes you ${fmtMoney(owedToMe)} for these.`
        : `You owe ${nameOf(partner)} ${fmtMoney(-owedToMe)} for these.`

  const nothing = ready.length + questionCount + withAgent.length === 0
  const isNew = nothing && cameEmpty && banks.length === 0
  const lead = nothing
    ? isNew
      ? 'Nothing to approve yet.'
      : 'Everything is approved.'
    : ready.length > 0
      ? `${plural(ready.length, 'charge')} sorted and ready.`
      : questionCount > 0
        ? ''
        : 'That’s everything for now.'

  return (
    <>
      <PageHeader
        heading={<Typography variant="pageTitle">Briefing</Typography>}
        people={
          partner && (
            <PersonSwitch value={person} onChange={(id) => window.history.pushState(null, '', `?ownerId=${id}`)} count={(id) => theirs(id).length} />
          )
        }
      />
      <PageColumn>
        <Stack gap={0.5}>
          <Typography variant="headline" component="h2" ref={headline} tabIndex={-1} sx={{ textWrap: 'pretty', ...focusOutline }}>
            {lead}{' '}
            {questionCount > 0 && (
              <Box component="span" sx={{ color: ready.length > 0 ? 'text.tertiary' : 'text.primary' }}>
                {plural(questionCount, 'question')} {questionCount === 1 ? 'is' : 'are'} left.
              </Box>
            )}
          </Typography>
          {isNew ? (
            <Stack align="start" gap={2}>
              <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
                Charges show up here once your bank reports them.
              </Typography>
              <Button variant="outlined" startIcon={<AccountBalanceIcon />} onClick={() => setLinkOpen(true)}>
                Link a bank
              </Button>
            </Stack>
          ) : partner && (
            <Typography variant="body" sx={{ color: 'text.secondary' }}>
              {data.agentRanAt
                ? `Your agent last ran ${whenRan(data.agentRanAt)}.`
                : `Your agent hasn’t run yet.${nothing ? '' : ' You can sort these yourself, or run it to get suggestions.'}`}
            </Typography>
          )}
          <BankStatus />
        </Stack>

      <ExitList key={person} grow>
        {updates.length > 0 && (
          <Box key="updates" sx={{ pt: 3 }}>
            <UpdateList updates={updates} ownerId={person} waiting={theirs(person)} onCredit={markUsed} onMoved={markMoved} onBalance={saveBalance} onCancelled={markCancelled} />
          </Box>
        )}

        {arrived.length + lateRefunds.length > 0 && (
          <Box key="refunds" component="section" aria-label="Refunds" sx={{ pt: updates.length > 0 ? 0 : 3 }}>
            <ExitList grow>
              {arrived.map((r) => (
                <RefundArrived key={r.id} refund={r} onApply={(chargeId) => applyRefund(r, chargeId)} onIgnore={() => ignoreRefund(r)} />
              ))}
              {lateRefunds.map((c) => (
                <RefundLate key={c.id} charge={c} onKeep={() => keepWaiting(c)} onFinish={(arrived) => finish(c, arrived)} />
              ))}
            </ExitList>
          </Box>
        )}

        {ready.length > 0 && hasNews && (
          <Typography key="ready" variant="title" component="h2" sx={{ pt: 5 }}>
            Ready to approve
          </Typography>
        )}

        {ready.length > 0 && (
          <Stack key="approve" gap={2} sx={{ pt: 2 }}>
            <Row gap={2} wrap>
              <Button variant="contained" onClick={(e) => e.detail < 2 && desk.approve(ready)}>
                {ready.length === 1 ? 'Approve' : `Approve all ${ready.length}`}
              </Button>
              <Typography variant="body" sx={{ flex: '1 1 240px', color: 'text.secondary', ...tabularNums }}>
                {[owed, 'Nothing counts until you approve it.'].filter(Boolean).join(' ')}
              </Typography>
            </Row>
            <ShareBar charges={ready} tall />
          </Stack>
        )}

        {groups.length > 0 && (
          <Box key="groups" component="section" aria-label="Sorted charges" sx={{ pt: 5 }}>
            <ExitList grow>
              {groups.map((g) => (
                <BriefingGroup key={g.key} group={g} desk={desk} />
              ))}
            </ExitList>
          </Box>
        )}

        {noteQuestions.length > 0 && (
          <Stack key="note-questions" component="section" gap={2} aria-labelledby="note-questions" sx={{ pt: 5 }}>
            <Typography id="note-questions" variant="title" component="h2">
              Which charge was this?
            </Typography>
            <Box>
              <ExitList grow>
                {noteQuestions.map(({ note, charges }) => (
                  <NoteQuestion
                    key={note.id}
                    note={note}
                    charges={charges}
                    onPick={(chargeId) => answerNote(note, () => actions.attachNote({ id: note.id, chargeId }))}
                    onNone={() => answerNote(note, () => actions.ruleOutCandidates({ id: note.id }))}
                  />
                ))}
              </ExitList>
            </Box>
          </Stack>
        )}

        {questions.length > 0 && (
          <Stack key="questions" component="section" gap={2} aria-labelledby="questions" sx={{ pt: 5 }}>
            <Typography id="questions" variant="title" component="h2">
              Needs your answer
            </Typography>
            <Box>
              <ExitList grow>
                {questions.map((g) => (
                  <BriefingQuestion key={g.key} group={g} desk={desk} />
                ))}
              </ExitList>
            </Box>
          </Stack>
        )}

        {withAgent.length > 0 && (
          <Stack key="with-agent" component="section" gap={2} aria-labelledby="with-agent" sx={{ pt: 5 }}>
            <Typography id="with-agent" variant="title" component="h2">
              Waiting for your agent’s next run
            </Typography>
            <Box>
              <ExitList grow>
                {withAgent.map((g) => (
                  <BriefingQuestion key={g.key} group={g} desk={desk} />
                ))}
              </ExitList>
            </Box>
          </Stack>
        )}

        {waitingRefunds.length > 0 && (
          <Stack key="waiting-refunds" component="section" gap={2} aria-labelledby="waiting-refunds" sx={{ pt: 5 }}>
            <Stack gap={0.5}>
              <Typography id="waiting-refunds" variant="title" component="h2">
                Waiting on refunds
              </Typography>
              <Typography variant="body" sx={{ color: 'text.secondary', ...tabularNums }}>
                {fmtMoney(sumMoney(waitingRefunds, (c) => c.expected))} is left out of your budgets until it arrives.
              </Typography>
            </Stack>
            <SurfaceCard>
              <ExitList grow>
                {waitingRefunds.map((c, i) => (
                  <RefundWaiting key={c.id} charge={c} last={i === waitingRefunds.length - 1} onFinish={(arrived) => finish(c, arrived)} />
                ))}
              </ExitList>
            </SurfaceCard>
          </Stack>
        )}

        {waitingNotes.length > 0 && (
          <Stack key="waiting-notes" component="section" gap={2} aria-labelledby="waiting-notes" sx={{ pt: 5 }}>
            <Typography id="waiting-notes" variant="title" component="h2">
              Notes waiting for a charge
            </Typography>
            <SurfaceCard>
              <ExitList grow>
                {waitingNotes.map((note, i) => (
                  <ListRow key={note.id} last={i === waitingNotes.length - 1} gap={1.5}>
                    <Stack gap={0.25} sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body" sx={{ overflowWrap: 'anywhere' }}>
                        &ldquo;{note.text}&rdquo;
                      </Typography>
                      <Typography variant="label" sx={{ color: 'text.secondary' }}>
                        {fmtDay(note.date)}
                      </Typography>
                    </Stack>
                    <Button
                      variant="subtle"
                      size="small"
                      aria-label={`Delete the note “${note.text}”`}
                      onClick={(e) => e.detail < 2 && deleteNote(note)}
                      sx={{ mr: -1.25 }}
                    >
                      Delete
                    </Button>
                  </ListRow>
                ))}
              </ExitList>
            </SurfaceCard>
          </Stack>
        )}
      </ExitList>

      {cameEmpty && (
        <LinkBankDialog
          open={linkOpen}
          onClose={() => setLinkOpen(false)}
          members={members}
          meId={me.id}
          createLinkToken={async () => (await send(createLinkToken({}))) ?? null}
          onLinked={async (input) => {
            const { error } = await attempt(linkBank(input))
            if (error) showError(error)
            return !error
          }}
        />
      )}

      {toDelete && (
        <DeleteTransactionDialog
          open={deleting != null}
          merchant={toDelete.merchant}
          amount={toDelete.amount}
          onClose={() => setDeleting(null)}
          onExited={doneDeleting}
          onConfirm={() => remove(toDelete)}
        />
      )}

      {toRefund && (
        <RefundDialog
          open={refundFor != null}
          onExited={doneRefunding}
          charge={toRefund}
          onClose={() => setRefundFor(null)}
          onSubmit={async (amount) => {
            const result = await attempt(expectRefund({ id: toRefund.id, amount }))
            if (result.data) showRefund(`Waiting on ${fmtMoney(amount)} from ${toRefund.merchant}.`, result.data)
            return result.error ?? null
          }}
        />
      )}

      {toNote && (
        <NoteDialog
          open={noteFor != null}
          onExited={doneNoting}
          charges={toNote}
          onClose={() => setNoteFor(null)}
          onSubmit={async (note) =>
            (await attempt(actions.setNote({ ids: toNote.map((c) => c.id), note }))).error ?? null
          }
        />
      )}

      {toSplit && (
        <SplitShareDialog
          open={splitFor != null}
          onExited={doneSplitting}
          onClose={() => setSplitFor(null)}
          merchant={toSplit.charges.length === 1 ? toSplit.charges[0].merchant : plural(toSplit.charges.length, 'charge')}
          amount={total(toSplit.charges)}
          payer={payerOf(toSplit.charges[0])}
          counterparty={otherOf(toSplit.charges[0])}
          initialCounterpartyAmount={
            toSplit.charges[0].partnerPercent == null ? null : sumMoney(toSplit.charges, partnerShare)
          }
          submitLabel={toSplit.files ? 'Approve' : 'Save'}
          unsplitLabel={toSplit.files ? 'Approve, not split' : 'Not split'}
          onSubmit={async (dollars) => {
            toSplit.onPick((dollars / total(toSplit.charges)) * 100)
            return null
          }}
        />
      )}
      </PageColumn>
    </>
  )
}
