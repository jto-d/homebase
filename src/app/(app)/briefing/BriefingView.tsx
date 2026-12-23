'use client'

import { useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import MuiLink from '@mui/material/Link'
import Snackbar from '@mui/material/Snackbar'
import Typography from '@mui/material/Typography'
import { MemberAvatar } from '@/components/MemberAvatar'
import { Row, Segmented, Stack } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { roundCents, sumMoney } from '@/lib/budget'
import { fmtMoney } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { tabularNums } from '@/lib/sx'
import type { ActionResult } from '@/server/action'
import type { Digest } from '@/server/briefing'
import { useHousehold } from '../HouseholdContext'
import { SplitShareDialog } from '../transactions/SplitShareDialog'
import * as actions from './actions'
import { BriefingGroup } from './BriefingGroup'
import { BriefingQuestion } from './BriefingQuestion'
import { partnerShare, plural, sortDigest, total, type Charge, type Edit } from './digest'
import { NoteDialog } from './NoteDialog'

/** What a group or question can do with its charges. */
export interface Desk {
  solo: boolean
  /** Whoever did not pay: "you" or a first name. */
  other: (charge: Charge) => string
  /** The categories this charge's payer can file into. */
  paths: (charge: Charge) => string[]
  /** Whether the other person has this category too, so it can take their share. */
  canSplit: (charge: Charge, category: string | null) => boolean
  /** Files the charges with the category and split they carry. */
  approve: (charges: Charge[]) => void
  edit: (charges: Charge[], edit: Edit) => void
  customSplit: (charges: Charge[], onPick: (percent: number) => void) => void
  tell: (charges: Charge[]) => void
  setAmount: (charge: Charge, amount: number) => void
  remove: (charge: Charge) => void
}

/** "today at 8:04 AM", in the browser's time zone. */
function whenRan(iso: string): string {
  const ran = new Date(iso)
  const time = ran.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const isToday = ran.toDateString() === new Date().toDateString()
  return `${isToday ? 'today' : ran.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at ${time}`
}

export function BriefingView({ data }: { data: Digest }) {
  const { me, partner, members } = useHousehold()
  const asked = useSearchParams().get('ownerId')
  const [person, setPerson] = useState(members.some((m) => m.id === asked) ? asked! : me.id)
  const [edits, setEdits] = useState<Record<string, Edit>>({})
  const [error, setError] = useState<string | null>(null)
  const [approved, setApproved] = useState<{ items: { id: string; category: string | null }[]; skipped: number } | null>(null)
  const [noteFor, setNoteFor] = useState<Charge[] | null>(null)
  const [splitFor, setSplitFor] = useState<{ charges: Charge[]; onPick: (percent: number) => void } | null>(null)
  const [, startTransition] = useTransition()
  /** Charges just approved or deleted, hidden until the server's list catches up. */
  const [gone, hide] = useOptimistic<string[], string[]>([], (prev, ids) => [...prev, ...ids])
  const [amounts, showAmount] = useOptimistic<Record<string, number>, Record<string, number>>({}, (prev, edit) => ({
    ...prev,
    ...edit,
  }))
  const headline = useRef<HTMLHeadingElement>(null)
  // The server doesn't know the reader's time zone, so this fills in after hydration.
  const ranAt = useSyncExternalStore(
    () => () => {},
    () => data.agentRanAt && whenRan(data.agentRanAt),
    () => '…'
  )

  const waiting = data.charges
    .filter((c) => !gone.includes(c.id))
    .map((c) => ({ ...c, amount: amounts[c.id] ?? c.amount }))
  const theirs = (id: string) => waiting.filter((c) => c.ownerId === id || c.ownerId === null)
  const { ready, groups, questions, withAgent } = sortDigest(theirs(person), edits)

  const nameOf = (id: string) => (id === me.id ? 'you' : memberLabel(members.find((m) => m.id === id) ?? me).split(' ')[0]!)
  const payerOf = (c: Charge) => members.find((m) => m.id === c.ownerId) ?? me
  const otherOf = (c: Charge) => (payerOf(c).id === me.id ? partner : me) ?? me

  async function send<T>(sent: Promise<ActionResult<T>>) {
    const result = await attempt(sent)
    setError(result.error ?? null)
    if (result.error) setApproved(null)
    return result.data
  }

  const desk: Desk = {
    solo: partner == null,
    other: (c) => nameOf(otherOf(c).id),
    paths: (c) => data.leaves.filter((l) => l.ownerId === payerOf(c).id).map((l) => l.path),
    canSplit: (c, category) => data.leaves.some((l) => l.ownerId === otherOf(c).id && l.path === category),
    approve: (charges) => {
      const items = charges.map((c) => ({
        id: c.id,
        amount: c.amount,
        category: c.category!,
        partnerAmount: partnerShare(c),
      }))
      const saved = new Map(charges.map((c) => [c.id, c.saved]))
      // The clicked button is about to go away, so move focus to the next one down, without scrolling.
      const here = document.activeElement?.closest('article')
      const places = [here, here?.nextElementSibling as HTMLElement | null | undefined, headline.current]
      requestAnimationFrame(() => places.find((el) => el?.isConnected)?.focus({ preventScroll: true }))
      startTransition(async () => {
        hide(items.map((i) => i.id))
        const result = await send(actions.approve({ items }))
        if (!result) return
        setApproved({
          items: result.done.map((id) => ({ id, category: saved.get(id) ?? null })),
          skipped: result.skipped.length,
        })
      })
    },
    edit: (charges, edit) =>
      setEdits((prev) => ({ ...prev, ...Object.fromEntries(charges.map((c) => [c.id, { ...prev[c.id], ...edit }])) })),
    customSplit: (charges, onPick) => setSplitFor({ charges, onPick }),
    tell: setNoteFor,
    setAmount: ({ id }, amount) =>
      startTransition(async () => {
        showAmount({ [id]: amount })
        await send(actions.setAmount({ id, amount }))
      }),
    remove: ({ id }) =>
      startTransition(async () => {
        hide([id])
        await send(actions.remove({ id }))
      }),
  }

  function undo() {
    if (!approved) return
    const { items } = approved
    setApproved(null)
    startTransition(async () => {
      const result = await send(actions.undo({ items }))
      if (result?.skipped.length) {
        setError(`${plural(result.skipped.length, 'charge')} changed after you approved, so nothing was undone there.`)
      }
    })
  }

  /** What approving `ready` does to each person's budget, and to who owes whom. */
  const adds = (id: string) => 
    sumMoney(ready, (c) => (payerOf(c).id === id ? roundCents(c.amount - partnerShare(c)) : partnerShare(c)))
  // A joint charge has no payer to pay back, so it never reaches the Split balance.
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

  const nothing = ready.length + questions.length + withAgent.length === 0
  const lead = nothing
    ? 'Everything is filed.'
    : ready.length > 0
      ? `${plural(ready.length, 'charge')} sorted and ready.`
      : questions.length > 0
        ? ''
        : 'That’s everything for now.'

  return (
    <Stack gap={5} sx={{ maxWidth: 720, mx: 'auto' }}>
      <Stack gap={2}>
        <Row justify="between" gap={2} wrap>
          {partner ? (
            <Segmented
              value={person}
              onChange={setPerson}
              options={members.map((m) => ({
                value: m.id,
                label: `${m.id === me.id ? 'You' : nameOf(m.id)} ${theirs(m.id).length}`,
                icon: <MemberAvatar member={m} size={20} />,
              }))}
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
          <Typography variant="pageTitle" ref={headline} tabIndex={-1} sx={{ textWrap: 'pretty', outline: 'none' }}>
            {lead}{' '}
            {questions.length > 0 && (
              <Box component="span" sx={{ color: ready.length > 0 ? 'text.tertiary' : 'text.primary' }}>
                {plural(questions.length, 'question')} {questions.length === 1 ? 'is' : 'are'} left.
              </Box>
            )}
          </Typography>
          <Typography variant="body" sx={{ color: 'text.secondary' }}>
            {data.agentRanAt
              ? `Your agent last ran ${ranAt}.`
              : `Your agent hasn’t run yet.${nothing ? '' : ' You can sort these yourself, or run it to get suggestions.'}`}
          </Typography>
        </Stack>

        {ready.length > 0 && (
          <Row gap={2} wrap>
            <Button variant="contained" onClick={() => desk.approve(ready)}>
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

      {noteFor && (
        <NoteDialog
          charges={noteFor}
          onClose={() => setNoteFor(null)}
          onSubmit={(note) =>
            startTransition(async () => {
              await send(actions.setNote({ ids: noteFor.map((c) => c.id), note }))
            })
          }
        />
      )}

      {splitFor && (
        <SplitShareDialog
          open
          onClose={() => setSplitFor(null)}
          merchant={splitFor.charges.length === 1 ? splitFor.charges[0]!.merchant : plural(splitFor.charges.length, 'charge')}
          amount={total(splitFor.charges)}
          payer={payerOf(splitFor.charges[0]!)}
          counterparty={otherOf(splitFor.charges[0]!)}
          initialCounterpartyAmount={
            splitFor.charges[0]!.partnerPercent == null ? null : sumMoney(splitFor.charges, partnerShare)
          }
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

      {/* Fixed, because the click that failed may be far down the page. */}
      <Snackbar open={error != null} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="error" variant="filled" onClose={() => setError(null)}>
          {error}
        </Alert>
      </Snackbar>
      <Snackbar
        open={approved != null}
        autoHideDuration={20_000}
        onClose={(_e, why) => why !== 'clickaway' && setApproved(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        message={
          approved &&
          [
            approved.items.length > 0 ? `Approved ${plural(approved.items.length, 'charge')}.` : null,
            approved.skipped > 0
              ? `Skipped ${plural(approved.skipped, 'charge')} already approved or changed since you loaded this.`
              : null,
          ]
            .filter(Boolean)
            .join(' ')
        }
        action={
          approved && approved.items.length > 0 ? (
            <Button size="small" color="inherit" onClick={undo}>
              Undo
            </Button>
          ) : null
        }
      />
    </Stack>
  )
}
