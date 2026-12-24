'use client'

import { useEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import MuiLink from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { toast } from 'sonner'
import { ListRow, Row, Stack, SurfaceCard } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { roundCents, sumMoney } from '@/lib/budget'
import { fmtDay, fmtMoney, plural, whenRan } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { focusOutline, tabularNums } from '@/lib/sx'
import type { ActionResult } from '@/server/action'
import type { Digest } from '@/server/briefing'
import type { WaitingNote } from '@/server/notes'
import { BankStatus } from '../BankStatus'
import { useHousehold } from '../HouseholdContext'
import { PersonSwitch } from '../PersonSwitch'
import { DeleteTransactionDialog } from '../transactions/DeleteTransactionDialog'
import { SplitShareDialog } from '../transactions/SplitShareDialog'
import * as actions from './actions'
import { BriefingGroup } from './BriefingGroup'
import { BriefingQuestion } from './BriefingQuestion'
import { leafName, partnerShare, sortDigest, total, type Charge, type Edit } from './digest'
import { NoteDialog } from './NoteDialog'
import { NoteQuestion } from './NoteQuestion'

interface CustomSplit {
  charges: Charge[]
  files: boolean
  onPick: (percent: number) => void
}

export interface Desk {
  solo: boolean
  other: (charge: Charge) => string
  paths: (charge: Charge) => string[]
  noSplit: (charge: Charge, category: string | null) => string | null
  approve: (charges: Charge[]) => void
  edit: (charges: Charge[], edit: Edit) => void
  customSplit: (split: CustomSplit) => void
  tell: (charges: Charge[]) => void
  setAmount: (charge: Charge, amount: number) => void
  remove: (charge: Charge) => void
}

const ERROR_TOAST = 'briefing-error'
const showError = (message: string) => toast.error(message, { id: ERROR_TOAST, duration: Infinity, closeButton: true })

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
  const [, startTransition] = useTransition()
  const [gone, hide] = useOptimistic<string[], string[]>([], (prev, ids) => [...prev, ...ids])
  const [amounts, showAmount] = useOptimistic<Record<string, number>, Record<string, number>>({}, (prev, edit) => ({
    ...prev,
    ...edit,
  }))
  const headline = useRef<HTMLHeadingElement>(null)
  const ranAt = useSyncExternalStore(
    () => () => {},
    () => data.agentRanAt && whenRan(data.agentRanAt),
    () => '…'
  )

  const waiting = data.charges
    .filter((c) => !gone.includes(c.id))
    .map((c) => ({ ...c, amount: amounts[c.id] ?? c.amount }))
  const theirs = (id: string) => waiting.filter((c) => c.ownerId === id || c.ownerId === null)
  const asks = data.notes
    .filter((n) => !gone.includes(n.id))
    .map((note) => ({ note, charges: waiting.filter((c) => note.candidateIds.includes(c.id)) }))
  const held = new Set(asks.flatMap((a) => a.charges.map((c) => c.id)))
  const { ready, groups, questions, withAgent } = sortDigest(
    theirs(person).filter((c) => !held.has(c.id)),
    edits
  )
  const noteQuestions = asks.filter(
    ({ note, charges }) =>
      charges.length > 0 && (note.ownerId === person || charges.some((c) => c.ownerId === person || c.ownerId === null))
  )
  const waitingNotes = asks.filter((a) => a.charges.length === 0 && a.note.ownerId === person).map((a) => a.note)
  const questionCount = questions.length + noteQuestions.length

  const nameOf = (id: string) => (id === me.id ? 'you' : memberLabel(members.find((m) => m.id === id) ?? me).split(' ')[0]!)
  const payerOf = (c: Charge) => members.find((m) => m.id === c.ownerId) ?? me
  const otherOf = (c: Charge) => (payerOf(c).id === me.id ? partner : me) ?? me

  async function send<T>(sent: Promise<ActionResult<T>>) {
    const result = await attempt(sent)
    if (result.error) showError(result.error)
    else toast.dismiss(ERROR_TOAST)
    return result.data
  }

  function keepFocus() {
    const here = document.activeElement?.closest('article')
    const places = [here, here?.nextElementSibling as HTMLElement | null | undefined, headline.current]
    requestAnimationFrame(() => places.find((el) => el?.isConnected)?.focus({ preventScroll: true }))
  }

  const desk: Desk = {
    solo: partner == null,
    other: (c) => nameOf(otherOf(c).id),
    paths: (c) => data.leaves.filter((l) => l.ownerId === payerOf(c).id).map((l) => l.path),
    noSplit: (c, category) => {
      const { id } = otherOf(c)
      if (!category || data.leaves.some((l) => l.ownerId === id && l.path === category)) return null
      return `${id === me.id ? 'You have' : `${nameOf(id)} has`} no ${leafName(category)} category, so this can’t be split.`
    },
    approve: (charges) => {
      const items = charges.map((c) => ({
        id: c.id,
        amount: c.amount,
        category: c.category!,
        partnerAmount: partnerShare(c),
      }))
      const saved = new Map(charges.map((c) => [c.id, c.saved]))
      keepFocus()
      startTransition(async () => {
        hide(items.map((i) => i.id))
        const result = await send(actions.approve({ items }))
        if (!result) return
        const done = result.done.map((id) => ({ id, category: saved.get(id) ?? null }))
        const message = [
          done.length > 0 ? `Approved ${plural(done.length, 'charge')}.` : null,
          result.skipped.length > 0
            ? `Skipped ${plural(result.skipped.length, 'charge')} already approved or changed since you loaded this.`
            : null,
        ]
        toast(message.filter(Boolean).join(' '), {
          duration: 20_000,
          action: done.length > 0 ? { label: 'Undo', onClick: () => undo(done) } : undefined,
        })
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
      if (result.error) {
        showError(result.error)
        return
      }
      toast('Deleted the note.', {
        duration: 20_000,
        action: {
          label: 'Undo',
          onClick: () =>
            startTransition(async () => {
              await send(actions.restoreNote({ text, date, ownerId }))
            }),
        },
      })
    })
  }

  function undo(items: { id: string; category: string | null }[]) {
    startTransition(async () => {
      const result = await send(actions.undo({ items }))
      if (result?.skipped.length) {
        showError(`${plural(result.skipped.length, 'charge')} changed after you approved, so nothing was undone there.`)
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
          adds(partner.id) > 0 ? `${fmtMoney(adds(partner.id))} to ${nameOf(partner.id)}’s` : null,
        ]
          .filter(Boolean)
          .join(' and ')}.`,
        owedToMe > 0 ? `${nameOf(partner.id)} owes you ${fmtMoney(owedToMe)} for these.` : null,
        owedToMe < 0 ? `You owe ${nameOf(partner.id)} ${fmtMoney(-owedToMe)} for these.` : null,
      ].filter(Boolean)
    : []

  const nothing = ready.length + questionCount + withAgent.length === 0
  const lead = nothing
    ? 'Everything is filed.'
    : ready.length > 0
      ? `${plural(ready.length, 'charge')} sorted and ready.`
      : questionCount > 0
        ? ''
        : 'That’s everything for now.'

  return (
    <Stack gap={5} sx={{ maxWidth: 720 }}>
      <Stack gap={2}>
        <Row justify="between" gap={2} wrap>
          {partner ? (
            <PersonSwitch
              value={person}
              onChange={(id) => window.history.pushState(null, '', `?ownerId=${id}`)}
              count={(id) => theirs(id).length}
              sx={{ ml: -1.25 }}
            />
          ) : (
            <span />
          )}
          <Typography variant="body">
            <MuiLink component={Link} href="/transactions">
              See all transactions
            </MuiLink>
          </Typography>
        </Row>

        <Stack gap={0.5}>
          <Typography variant="pageTitle" ref={headline} tabIndex={-1} sx={{ textWrap: 'pretty', ...focusOutline }}>
            {lead}{' '}
            {questionCount > 0 && (
              <Box component="span" sx={{ color: ready.length > 0 ? 'text.tertiary' : 'text.primary' }}>
                {plural(questionCount, 'question')} {questionCount === 1 ? 'is' : 'are'} left.
              </Box>
            )}
          </Typography>
          <Typography variant="body" sx={{ color: 'text.secondary' }}>
            {data.agentRanAt
              ? `Your agent last ran ${ranAt}.`
              : `Your agent hasn’t run yet.${nothing ? '' : ' You can sort these yourself, or run it to get suggestions.'}`}
          </Typography>
        </Stack>
        <BankStatus />

        {ready.length > 0 && (
          <Row gap={2} wrap>
            <Button variant="contained" onClick={(e) => e.detail < 2 && desk.approve(ready)}>
              Approve all {ready.length}
            </Button>
            <Typography variant="body" sx={{ flex: '1 1 240px', color: 'text.secondary', ...tabularNums }}>
              {[...effects, 'Nothing counts until you approve it.'].join(' ')}
            </Typography>
          </Row>
        )}
      </Stack>

      {groups.length > 0 && (
        <Box component="section" aria-label="Sorted charges">
          {groups.map((g) => (
            <BriefingGroup key={g.key} group={g} desk={desk} />
          ))}
        </Box>
      )}

      {noteQuestions.length > 0 && (
        <Stack component="section" gap={2} aria-labelledby="note-questions">
          <Typography id="note-questions" variant="title" component="h2">
            Which charge was this?
          </Typography>
          <Box>
            {noteQuestions.map(({ note, charges }) => (
              <NoteQuestion
                key={note.id}
                note={note}
                charges={charges}
                onPick={(chargeId) => answerNote(note, () => actions.attachNote({ id: note.id, chargeId }))}
                onNone={() => answerNote(note, () => actions.ruleOutCandidates({ id: note.id }))}
              />
            ))}
          </Box>
        </Stack>
      )}

      {questions.length > 0 && (
        <Stack component="section" gap={2} aria-labelledby="questions">
          <Typography id="questions" variant="title" component="h2">
            Needs your answer
          </Typography>
          <Box>
            {questions.map((g) => (
              <BriefingQuestion key={g.key} group={g} desk={desk} />
            ))}
          </Box>
        </Stack>
      )}

      {withAgent.length > 0 && (
        <Stack component="section" gap={2} aria-labelledby="with-agent">
          <Typography id="with-agent" variant="title" component="h2">
            Waiting for your agent’s next run
          </Typography>
          <Box>
            {withAgent.map((g) => (
              <BriefingQuestion key={g.key} group={g} desk={desk} />
            ))}
          </Box>
        </Stack>
      )}

      {waitingNotes.length > 0 && (
        <Stack component="section" gap={2} aria-labelledby="waiting-notes">
          <Typography id="waiting-notes" variant="title" component="h2">
            Notes waiting for a charge
          </Typography>
          <SurfaceCard>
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
                >
                  Delete
                </Button>
              </ListRow>
            ))}
          </SurfaceCard>
        </Stack>
      )}

      {deleting && (
        <DeleteTransactionDialog
          merchant={deleting.merchant}
          amount={deleting.amount}
          onClose={() => setDeleting(null)}
          onConfirm={() => remove(deleting)}
        />
      )}

      {noteFor && (
        <NoteDialog
          charges={noteFor}
          onClose={() => setNoteFor(null)}
          onSubmit={async (note) =>
            (await attempt(actions.setNote({ ids: noteFor.map((c) => c.id), note }))).error ?? null
          }
        />
      )}

      {splitFor && (
        <SplitShareDialog
          onClose={() => setSplitFor(null)}
          merchant={splitFor.charges.length === 1 ? splitFor.charges[0]!.merchant : plural(splitFor.charges.length, 'charge')}
          amount={total(splitFor.charges)}
          payer={payerOf(splitFor.charges[0]!)}
          counterparty={otherOf(splitFor.charges[0]!)}
          initialCounterpartyAmount={
            splitFor.charges[0]!.partnerPercent == null ? null : sumMoney(splitFor.charges, partnerShare)
          }
          submitLabel={splitFor.files ? 'File with this split' : 'Save'}
          unsplitLabel={splitFor.files ? 'File, not split' : 'Not split'}
          onSubmit={async (dollars) => {
            splitFor.onPick((dollars / total(splitFor.charges)) * 100)
            return true
          }}
          onUnsplit={async () => {
            splitFor.onPick(0)
            return true
          }}
        />
      )}
    </Stack>
  )
}
