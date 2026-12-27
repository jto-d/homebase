import { useState } from 'react'
import Link from 'next/link'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { AppDialog, Row, Segmented, Stack } from '@/components/ui'
import { parseMoney } from '@/lib/budget'
import { dayOf } from '@/lib/date'
import { fmtDay, fmtDollars, fmtMoney, fmtNearDay, typedMoney } from '@/lib/format'
import { firstName, memberLabel } from '@/lib/members'
import { MAX_PRICE, SUBSCRIPTION_TYPES, type SubscriptionType, type TrackedSubscription } from '@/lib/subscriptions'
import { inputText, tabularNums } from '@/lib/sx'
import { radius, space } from '@/lib/tokens'
import { useHeld } from '@/lib/useHeld'
import { useSubmit } from '@/lib/useSubmit'
import type { SubscriptionInput } from '@/server/subscriptions'
import { useHousehold } from '../HouseholdContext'
import { useSplitWords } from './useSplitWords'

const JOINT = '__joint__'

export type Editing = TrackedSubscription | 'new'

interface FormProps {
  budgetLine: string | null
  onClose: () => void
  onSave: (input: SubscriptionInput, sub: TrackedSubscription | null) => Promise<string | null>
  onCancelled: (sub: TrackedSubscription) => void
  onStillPaying: (sub: TrackedSubscription) => void
  onDelete: (sub: TrackedSubscription) => void
}

export function SubscriptionDialog({ editing, onExited, ...form }: FormProps & { editing: Editing | null; onExited: () => void }) {
  const [held, forget] = useHeld(editing)
  const { saving, error, setError, submit } = useSubmit(form.onClose)
  if (!held) return null
  const sub = held === 'new' ? null : held
  function handleExited() {
    forget()
    setError(null)
    onExited()
  }
  return (
    <AppDialog
      open={editing != null}
      onClose={() => !saving && form.onClose()}
      onExited={handleExited}
      title={sub ? sub.name : 'Add a subscription'}
    >
      <SubscriptionForm key={sub?.id ?? 'new'} sub={sub} saving={saving} error={error} submit={submit} {...form} />
    </AppDialog>
  )
}

function Status({
  sub,
  saving,
  onCancelled,
  onStillPaying,
}: Pick<FormProps, 'onCancelled' | 'onStillPaying'> & { sub: TrackedSubscription; saving: boolean }) {
  if (sub.missing) {
    return (
      <Stack align="start" gap={1.5} sx={{ p: 2, bgcolor: 'background.control', borderRadius: radius.field }}>
        <Typography variant="body" sx={{ textWrap: 'pretty', ...tabularNums }}>
          {sub.price == null ? 'A charge was' : `${fmtMoney(sub.price)} was`} expected on {fmtDay(sub.next)}, but no linked account shows
          it. It may have stopped, or changed its name or card.
        </Typography>
        <Row gap={1} wrap>
          <Button variant="outlined" size="small" disabled={saving} onClick={() => onStillPaying(sub)}>
            Still paying
          </Button>
          <Button variant="outlined" size="small" disabled={saving} onClick={() => onCancelled(sub)}>
            I cancelled it
          </Button>
        </Row>
      </Stack>
    )
  }
  return (
    <Row justify="between" gap={1.5} wrap>
      <Stack>
        <Typography variant="body" sx={tabularNums}>
          {sub.last
            ? `Last charge: ${fmtMoney(sub.last.amount)} on ${fmtNearDay(sub.last.day)}`
            : sub.names.length > 0
              ? 'No charge yet'
              : 'Added by hand'}
        </Typography>
        {sub.change && sub.price != null && (
          <Typography variant="label" sx={{ color: 'text.secondary', ...tabularNums }}>
            {sub.price > sub.change.from ? 'Up' : 'Down'} from {fmtMoney(sub.change.from)} on {fmtNearDay(sub.change.day)}
          </Typography>
        )}
      </Stack>
      <Row gap={0.5} sx={{ ml: sub.last ? -1.25 : 0 }}>
        {sub.last && (
          <Button
            component={Link}
            href={`/transactions?${new URLSearchParams({ q: sub.last.merchant })}`}
            variant="subtle"
            size="small"
            aria-label={`See ${sub.name} charges`}
          >
            See charges
          </Button>
        )}
        <Button variant="outlined" size="small" disabled={saving} onClick={() => onCancelled(sub)}>
          I cancelled it
        </Button>
      </Row>
    </Row>
  )
}

function SubscriptionForm({
  sub,
  budgetLine,
  saving,
  error,
  submit,
  onClose,
  onSave,
  onDelete,
  ...status
}: FormProps & Pick<ReturnType<typeof useSubmit>, 'saving' | 'error' | 'submit'> & { sub: TrackedSubscription | null }) {
  const { me, partner, members } = useHousehold()
  const { otherThan } = useSplitWords()
  const hasKeyboard = useMediaQuery('(pointer: fine)', { noSsr: true })
  const savedPercent = sub?.partnerPercent ?? 0
  const [name, setName] = useState(sub?.name ?? '')
  const [type, setType] = useState(sub?.type ?? '')
  const [typedPrice, setPrice] = useState(sub?.price == null ? '' : typedMoney(sub.price))
  const [yearly, setYearly] = useState(sub?.yearly ?? false)
  const [nextDate, setNextDate] = useState(sub?.next ?? '')
  const [owner, setOwner] = useState(sub ? (sub.ownerId ?? JOINT) : me.id)
  const [split, setSplit] = useState(savedPercent === 0 ? 'none' : savedPercent === 50 ? 'half' : 'custom')
  const [typedPercent, setPercent] = useState(String(savedPercent === 0 || savedPercent === 50 ? 30 : savedPercent))
  const [inBudget, setInBudget] = useState(sub?.inBudget ?? true)
  const [typedNames, setNames] = useState(sub?.names.join(', ') ?? '')
  const [checked, setChecked] = useState(false)

  const noPrice = typedPrice.trim() === ''
  const price = noPrice ? null : parseMoney(typedPrice)
  const partnerPercent = split === 'none' ? 0 : split === 'half' ? 50 : Number(typedPercent)
  const ownerId = owner === JOINT ? null : owner
  const other = otherThan(ownerId ?? members[0]!.id)
  const errors = {
    name: name.trim() ? null : 'Give it a name',
    type: type ? null : 'Pick a type',
    price: noPrice || price ? (price != null && price > MAX_PRICE ? 'That amount is too large' : null) : 'Enter a price, like 17.99',
    next: nextDate ? null : 'Pick a date',
    percent: split === 'custom' && !(partnerPercent >= 1 && partnerPercent <= 100) ? '1 to 100' : null,
  }
  const check = (key: keyof typeof errors) => ({ error: checked && errors[key] != null, helperText: checked && errors[key] })

  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setChecked(true)
    const wrong = Object.entries(errors).find(([, message]) => message)?.[0]
    if (wrong) return e.currentTarget.querySelector<HTMLElement>(`#subscription-${wrong}`)?.focus()

    const names = typedNames.split(',').map((n) => n.trim()).filter(Boolean)
    const sameNames = names.join() === sub?.names.join()
    submit(() =>
      onSave(
        {
          name,
          type: type as SubscriptionType,
          price,
          yearly,
          nextDate,
          billDay: sub && nextDate === sub.next ? sub.billDay : dayOf(nextDate),
          ownerId,
          partnerPercent: partner ? partnerPercent : 0,
          names,
          unseen: sameNames && (sub?.unseen ?? false),
          cancelledOn: null,
          since: sub?.since ?? nextDate,
          inBudget,
        },
        sub
      )
    )
  }

  return (
    <Box component="form" noValidate onSubmit={handleSubmit} sx={{ px: space.dialogInset, pt: 0.75, pb: space.dialogInset, overflowY: 'auto' }}>
      <Stack gap={2}>
        {sub && <Status sub={sub} saving={saving} {...status} />}
        <TextField
          id="subscription-name"
          label="Name"
          size="small"
          autoComplete="off"
          autoFocus={!sub && hasKeyboard}
          value={name}
          onChange={(e) => setName(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 100 } }}
          sx={inputText}
          {...check('name')}
        />
        <TextField id="subscription-type" label="Type" size="small" select value={type} onChange={(e) => setType(e.target.value)} sx={inputText} {...check('type')}>
          {SUBSCRIPTION_TYPES.map((t) => (
            <MenuItem key={t} value={t}>
              {t}
            </MenuItem>
          ))}
        </TextField>
        <Stack gap={0.75}>
          <Row gap={1.5} wrap>
            <TextField
              id="subscription-price"
              label="Price"
              size="small"
              autoComplete="off"
              value={typedPrice}
              onChange={(e) => setPrice(e.target.value)}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              sx={{ ...inputText, flex: '1 1 120px' }}
              {...check('price')}
            />
            <Segmented
              value={yearly ? 'year' : 'month'}
              onChange={(v) => setYearly(v === 'year')}
              options={[
                { value: 'month', label: 'Monthly' },
                { value: 'year', label: 'Yearly' },
              ]}
            />
          </Row>
          <Typography variant="label" sx={{ color: 'text.secondary', ...tabularNums }}>
            {price && !yearly ? `${fmtDollars(price * 12)} a year. ` : ''}
            {noPrice ? 'Leave the price empty if you don’t know it yet.' : 'Use what it will cost next time, not a promo price.'}
          </Typography>
        </Stack>
        <TextField
          id="subscription-next"
          label={yearly ? 'Renews on' : 'Next charge'}
          type="date"
          size="small"
          value={nextDate}
          onChange={(e) => setNextDate(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
          sx={inputText}
          {...check('next')}
        />
        {partner && (
          <>
            <TextField id="subscription-owner" label="Paid by" size="small" select value={owner} onChange={(e) => setOwner(e.target.value)} sx={inputText}>
              {members.map((m) => (
                <MenuItem key={m.id} value={m.id}>
                  {memberLabel(m)}
                </MenuItem>
              ))}
              <MenuItem value={JOINT}>Joint account</MenuItem>
            </TextField>
            <Row gap={1.5} wrap>
              <Segmented
                value={split}
                onChange={setSplit}
                options={[
                  { value: 'none', label: 'Not split' },
                  { value: 'half', label: '50/50' },
                  { value: 'custom', label: 'Custom' },
                ]}
              />
              {split === 'custom' && (
                <TextField
                  id="subscription-percent"
                  label={`${other.id === me.id ? 'Your' : `${firstName(other)}’s`} %`}
                  size="small"
                  autoComplete="off"
                  value={typedPercent}
                  onChange={(e) => setPercent(e.target.value.replace(/\D/g, ''))}
                  slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                  sx={{ ...inputText, width: 104 }}
                  {...check('percent')}
                />
              )}
            </Row>
          </>
        )}
        {budgetLine && (
          <TextField
            id="subscription-budget"
            label="Budget line"
            size="small"
            select
            value={inBudget ? 'follows' : 'other'}
            onChange={(e) => setInBudget(e.target.value === 'follows')}
            helperText={
              inBudget
                ? `The ${budgetLine} budget goes up by its price in each month it charges.`
                : `Its price isn’t added to the ${budgetLine} budget. Pick this when another line covers it, like a gym.`
            }
            sx={inputText}
          >
            <MenuItem value="follows">{budgetLine}</MenuItem>
            <MenuItem value="other">Another line</MenuItem>
          </TextField>
        )}
        <TextField
          id="subscription-names"
          label="Name on Transactions"
          size="small"
          autoComplete="off"
          value={typedNames}
          onChange={(e) => setNames(e.target.value)}
          helperText="Homebase uses it to follow the price and date. Put a comma between names. Leave it empty if the card isn’t linked."
          slotProps={{ htmlInput: { spellCheck: false } }}
          sx={inputText}
        />
        {error && (
          <Typography variant="body" role="alert" sx={{ color: 'error.main' }}>
            {error}
          </Typography>
        )}
        <Row justify="end" gap={1}>
          {sub && (
            <Button color="error" size="small" disabled={saving} onClick={() => onDelete(sub)} sx={{ mr: 'auto', ml: -0.75 }}>
              Delete
            </Button>
          )}
          <Button variant="subtle" size="small" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" size="small" loading={saving}>
            {sub ? 'Save' : 'Add subscription'}
          </Button>
        </Row>
      </Stack>
    </Box>
  )
}
