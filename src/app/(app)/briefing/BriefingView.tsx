'use client'

import { useEffect, useOptimistic, useRef, useState, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import type { Member } from '@/components/MemberAvatar'
import { ExitList, ListRow, Row, Stack, SurfaceCard } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { roundCents, sumMoney } from '@/lib/budget'
import { today } from '@/lib/date'
import { fmtDay, fmtDollars, fmtMoney, plural, whenRan } from '@/lib/format'
import { firstName } from '@/lib/members'
import { clearError, showDone, showError } from '@/lib/notify'
import { focusOutline, tabularNums } from '@/lib/sx'
import type { UpdateOf } from '@/lib/updates'
import { useHeld } from '@/lib/useHeld'
import type { ActionResult } from '@/server/action'
import type { Digest, Undo } from '@/server/briefing'
import type { WaitingNote } from '@/server/notes'
import { BankStatus } from '../BankStatus'
import { useHousehold } from '../HouseholdContext'
import { PersonSwitch } from '../PersonSwitch'
import { cancel } from '../subscriptions/actions'
import { DeleteTransactionDialog } from '../transactions/DeleteTransactionDialog'
import { SplitShareDialog } from '../transactions/SplitShareDialog'
import * as actions from './actions'
import { BriefingGroup } from './BriefingGroup'
import { BriefingQuestion } from './BriefingQuestion'
import { partnerShare, sortDigest, total, type Charge, type Edit } from './digest'
import { NoteDialog } from './NoteDialog'
import { NoteQuestion } from './NoteQuestion'
import { UpdateList } from './updates/UpdateList'

interface CustomSplit {
  charges: Charge[]
  files: boolean
  onPick: (percent: number) => void
}

export interface Desk {
  solo: boolean
  other: (charge: Charge) => string
  paths: (charge: Charge) => string[]
  approve: (charges: Charge[]) => void
  edit: (charges: Charge[], edit: Edit) => void
  customSplit: (split: CustomSplit) => void
  tell: (charges: Charge[]) => void
  setAmount: (charge: Charge, amount: number) => void
  remove: (charge: Charge) => void
}

export function BriefingView({ data }: { data: Digest }) {
  const { me, partner, members, waitingCount } = useHousehold()
  const router = useRouter()
  const loadedCount = data.charges.filter((c) => c.ownerId === me.id || c.ownerId === null).length
  useEffect(() => {
    if (loadedCount !== waitingCount) router.refresh()
  }, [loadedCount, waitingCount, router])
  const asked = useSearchParams().get('ownerId')
  const person = members.find((m) => m.id === asked)?.id ?? me.id
  const [edits, setEdits] = useState<Record<string, Edit>>({})
  const [deleting, setDeleting] = useState<Charge | null>(null)
  const [noteFor, setNoteFor] = useState<Charge[] | null>(null)
  const [splitFor, setSplitFor] = useState<CustomSplit | null>(null)
  const [toDelete, doneDeleting] = useHeld(deleting)
  const [toNote, doneNoting] = useHeld(noteFor)
  const [toSplit, doneSplitting] = useHeld(splitFor)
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
  const questionCount = questions.length + noteQuestions.length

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
    remove: setDeleting,
  }

  function remove({ id }: Charge) {
    requestAnimationFrame(() => headline.current?.focus({ preventScroll: true }))
    startTransition(async () => {
      hide([id])
      await send(actions.remove({ id }))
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

  function undo(items: Undo[]) {
    startTransition(async () => {
      const result = await send(actions.undo({ items }))
      if (result?.skipped.length) {
        showError(`${plural(result.skipped.length, 'charge')} changed after you approved, so undo skipped ${result.skipped.length === 1 ? 'it' : 'them'}.`)
      }
    })
  }

  const adds = (id: string) =>
    sumMoney(ready, (c) => (payerOf(c).id === id ? roundCents(c.amount - partnerShare(c)) : partnerShare(c)))
  const owedToMe = sumMoney(
    ready.filter((c) => c.ownerId),
    (c) => (c.ownerId === me.id ? partnerShare(c) : -partnerShare(c))
  )
  const effects = partner
    ? [
        `Adds ${[
          adds(me.id) > 0 ? `${fmtMoney(adds(me.id))} to your budget` : null,
          adds(partner.id) > 0 ? `${fmtMoney(adds(partner.id))} to ${nameOf(partner)}’s${adds(me.id) > 0 ? '' : ' budget'}` : null,
        ]
          .filter(Boolean)
          .join(' and ')}.`,
        owedToMe > 0 ? `${nameOf(partner)} owes you ${fmtMoney(owedToMe)} for these.` : null,
        owedToMe < 0 ? `You owe ${nameOf(partner)} ${fmtMoney(-owedToMe)} for these.` : null,
      ].filter(Boolean)
    : []

  const nothing = ready.length + questionCount + withAgent.length === 0
  const lead = nothing
    ? 'Everything is approved.'
    : ready.length > 0
      ? `${plural(ready.length, 'charge')} sorted and ready.`
      : questionCount > 0
        ? ''
        : 'That’s everything for now.'

  return (
    <Stack sx={{ maxWidth: 720 }}>
      <Stack gap={2}>
        {partner && (
          <PersonSwitch
            value={person}
            onChange={(id) => window.history.pushState(null, '', `?ownerId=${id}`)}
            count={(id) => theirs(id).length}
            sx={{ ml: -1.25 }}
          />
        )}

        <Stack gap={0.5}>
          <Typography variant="pageTitle" ref={headline} tabIndex={-1} sx={{ textWrap: 'pretty', ...focusOutline }}>
            {lead}{' '}
            {questionCount > 0 && (
              <Box component="span" sx={{ color: ready.length > 0 ? 'text.tertiary' : 'text.primary' }}>
                {plural(questionCount, 'question')} {questionCount === 1 ? 'is' : 'are'} left.
              </Box>
            )}
          </Typography>
          {partner && (
            <Typography variant="body" sx={{ color: 'text.secondary' }}>
              {data.agentRanAt
                ? `Your agent last ran ${whenRan(data.agentRanAt)}.`
                : `Your agent hasn’t run yet.${nothing ? '' : ' You can sort these yourself, or run it to get suggestions.'}`}
            </Typography>
          )}
          <BankStatus />
        </Stack>
      </Stack>

      <ExitList key={person} grow>
        {updates.length > 0 && (
          <Box key="updates" sx={{ pt: 3 }}>
            <UpdateList updates={updates} ownerId={person} waiting={theirs(person)} onMoved={markMoved} onBalance={saveBalance} onCancelled={markCancelled} />
          </Box>
        )}

        {ready.length > 0 && updates.length > 0 && (
          <Typography key="ready" variant="title" component="h2" sx={{ pt: 5 }}>
            Ready to approve
          </Typography>
        )}

        {ready.length > 0 && (
          <Row key="approve" gap={2} wrap sx={{ pt: 2 }}>
            <Button variant="contained" onClick={(e) => e.detail < 2 && desk.approve(ready)}>
              {ready.length === 1 ? 'Approve' : `Approve all ${ready.length}`}
            </Button>
            <Typography variant="body" sx={{ flex: '1 1 240px', color: 'text.secondary', ...tabularNums }}>
              {[...effects, 'Nothing counts until you approve it.'].join(' ')}
            </Typography>
          </Row>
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
    </Stack>
  )
}
