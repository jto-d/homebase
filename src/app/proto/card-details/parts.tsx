import { useId, useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Collapse from '@mui/material/Collapse'
import Popover from '@mui/material/Popover'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { PanelSection } from '@/app/(app)/PanelSection'
import { focusRing } from '@/app/(app)/navItems'
import { useHousehold } from '@/app/(app)/HouseholdContext'
import { CardSection, type CardEdits, type LinkedCard } from '@/app/(app)/accounts/CardSection'
import { whereHeld } from '@/app/(app)/accounts/accounts'
import { Chevron, Row, Stack } from '@/components/ui'
import type { CatalogPerk } from '@/lib/cardCatalog'
import { typedMoney } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { COARSE, HOVER, inputText, tabularNums, TOUCH_SIZE } from '@/lib/sx'
import { radius, shadow } from '@/lib/tokens'
import type { Account } from '@/server/accounts'
import { DAY } from './data'
import { dayWithYear, fmtCredit, whyDone, type Credit, type Edits, type FeeYear } from './model'

export const quiet = { color: 'text.secondary' }

export const plainButton = {
  display: 'flex',
  alignItems: 'flex-start',
  border: 0,
  p: 0,
  bgcolor: 'transparent',
  fontFamily: 'inherit',
  color: 'text.primary',
  textAlign: 'start',
  cursor: 'pointer',
  touchAction: 'manipulation',
  borderRadius: radius.inner,
  ...focusRing,
}

const inline = { flex: 'none', minWidth: 0, px: 1, mr: -1 }

function Ask({
  text,
  about,
  question,
  hint,
  date,
  max,
  wide,
  onSave,
}: {
  text: string
  about: string
  question: string
  hint?: string
  date?: boolean
  max?: number
  wide?: boolean
  onSave: (value: string) => void
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [value, setValue] = useState('')
  const id = useId()
  const amount = Number(value)
  const isBad = date ? !value || value > DAY : !(amount > 0 && amount <= max!)

  return (
    <>
      <Button
        variant={wide ? 'contained' : 'text'}
        size={wide ? 'medium' : 'small'}
        fullWidth={wide}
        aria-label={wide ? undefined : `${text}, ${about}`}
        onClick={(e) => {
          setValue(date ? DAY : typedMoney(max!))
          setAnchor(e.currentTarget)
        }}
        sx={{ whiteSpace: 'nowrap', ...(wide ? {} : inline) }}
      >
        {text}
      </Button>
      <Popover
        anchorEl={anchor}
        open={anchor != null}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: 0.5, width: 264, border: '1px solid', borderColor: 'divider', boxShadow: shadow.overlay } } }}
      >
        <Stack
          component="form"
          gap={1.5}
          onSubmit={(e: React.FormEvent) => {
            e.preventDefault()
            if (isBad) return
            setAnchor(null)
            onSave(value)
          }}
          sx={{ p: 2 }}
        >
          <Typography id={id} variant="bodyStrong">
            {question}
          </Typography>
          <TextField
            autoFocus
            size="small"
            fullWidth
            type={date ? 'date' : 'text'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={(e) => !date && e.target.select()}
            helperText={hint}
            slotProps={{
              htmlInput: { 'aria-labelledby': id, inputMode: date ? undefined : 'decimal', max: date ? DAY : undefined },
              input: { startAdornment: date ? undefined : <Box component="span" sx={{ mr: 0.5, ...quiet }}>$</Box> },
            }}
            sx={inputText}
          />
          <Button type="submit" variant="contained" size="small" disabled={isBad}>
            Save
          </Button>
        </Stack>
      </Popover>
    </>
  )
}

export function UseButton({ credit, onUse, wide }: { credit: Credit; onUse: Edits['onUse']; wide?: boolean }) {
  const { terms, status } = credit
  const text = wide ? 'Mark used' : 'Use'
  if (terms.uses || status.nextUse === null) {
    return (
      <Button
        variant={wide ? 'contained' : 'text'}
        size={wide ? 'medium' : 'small'}
        fullWidth={wide}
        aria-label={wide ? undefined : `${text}, ${terms.name}`}
        onClick={(e) => e.detail < 2 && onUse(credit, status.nextUse ?? 0)}
        sx={wide ? undefined : inline}
      >
        {text}
      </Button>
    )
  }
  return (
    <Ask
      text={text}
      about={terms.name}
      question="How much did you use?"
      hint={`${fmtCredit(status.nextUse)} left`}
      max={status.nextUse}
      wide={wide}
      onSave={(value) => onUse(credit, Number(value))}
    />
  )
}

export function SetUpButton({ terms, onSetUp, wide }: { terms: CatalogPerk; onSetUp: Edits['onSetUp']; wide?: boolean }) {
  return (
    <Ask
      date
      text={wide ? 'Mark turned on' : 'Mark on'}
      about={terms.name}
      question="When did you turn it on?"
      wide={wide}
      onSave={(day) => onSetUp(terms, day)}
    />
  )
}

export function OpenedPrompt({ onOpened, why }: { onOpened: Edits['onOpened']; why: string }) {
  return (
    <Row justify="between" gap={1.5}>
      <Typography variant="label" sx={{ ...quiet, textWrap: 'pretty' }}>
        {why}
      </Typography>
      <Ask date text="Add date" about="date opened" question="When did you open this card?" onSave={onOpened} />
    </Row>
  )
}

export function Expander({ title, count, value, startOpen = false, children }: { title: string; count?: number; value?: string; startOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(startOpen)
  return (
    <Box component="section" aria-label={title} sx={{ borderTop: '1px solid', borderColor: 'divider' }}>
      <Box
        component="button"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        sx={{
          ...plainButton,
          alignItems: 'center',
          gap: 0.75,
          width: '100%',
          minHeight: 48,
          px: 2.5,
          borderRadius: 0,
          typography: 'label',
          ...quiet,
          [HOVER]: { '&:hover': { bgcolor: 'hover.row' } },
        }}
      >
        {title}
        <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto', ...tabularNums }}>
          {value ?? count}
          <Chevron open={open} />
        </Box>
      </Box>
      <Collapse in={open} unmountOnExit>
        {children}
      </Collapse>
    </Box>
  )
}

export function PerkRow({
  name,
  sub,
  value,
  action,
  children,
}: {
  name: string
  sub?: string
  value?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <Box sx={{ py: 0.5 }}>
      <Row gap={1}>
        <Box
          component="button"
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          sx={{ ...plainButton, flex: 1, minWidth: 0, minHeight: 40, [COARSE]: { minHeight: TOUCH_SIZE }, alignItems: 'center', gap: 0.5, ml: -0.5 }}
        >
          <Box component="span" sx={{ display: 'flex', flex: 'none', ...quiet }}>
            <Chevron open={open} />
          </Box>
          <Box component="span" sx={{ minWidth: 0 }}>
            <Box component="span" sx={{ display: 'block', typography: 'body', textWrap: 'pretty' }}>
              {name}
            </Box>
            {sub && (
              <Box component="span" sx={{ display: 'block', typography: 'label', ...quiet }}>
                {sub}
              </Box>
            )}
          </Box>
        </Box>
        {value && (
          <Box component="span" sx={{ flex: 'none', typography: 'bodyStrong', ...tabularNums }}>
            {value}
          </Box>
        )}
        {action}
      </Row>
      <Collapse in={open} unmountOnExit>
        <Box sx={{ pl: 2, pt: 0.5, pb: 1 }}>{children}</Box>
      </Collapse>
    </Box>
  )
}

export function NoPerks() {
  return (
    <PanelSection title="Perks">
      <Typography variant="body" sx={quiet}>
        This card has no perks to track.
      </Typography>
    </PanelSection>
  )
}

export function HowTo({ terms }: { terms: CatalogPerk }) {
  return (
    <Typography variant="label" component="p" sx={{ m: 0, ...quiet, textWrap: 'pretty' }}>
      {terms.how}
    </Typography>
  )
}

export function Done({ done }: { done: Credit[] }) {
  if (done.length === 0) return null
  return (
    <Expander title="Used or already on" count={done.length}>
      <Stack gap={0.5} sx={{ px: 2.5, pb: 2 }}>
        {done.map((c) => (
          <Row key={c.terms.key} justify="between" align="baseline" gap={2} sx={{ minHeight: 28, typography: 'body' }}>
            <Box component="span" sx={{ minWidth: 0, textWrap: 'pretty' }}>
              {c.terms.name}
            </Box>
            <Box component="span" sx={{ flex: 'none', typography: 'label', ...quiet }}>
              {whyDone(c)}
            </Box>
          </Row>
        ))}
      </Stack>
    </Expander>
  )
}

export function FeeBar({ year }: { year: FeeYear }) {
  if (year.fee === 0) return null
  return (
    <Box aria-hidden sx={{ height: 6, borderRadius: radius.pill, bgcolor: 'background.control', overflow: 'hidden' }}>
      <Box sx={{ height: 1, width: `${Math.min(100, (year.back / year.fee) * 100)}%`, borderRadius: radius.pill, bgcolor: 'chart.spent' }} />
    </Box>
  )
}

export function FeeSection({ year }: { year: FeeYear }) {
  return (
    <PanelSection title="Annual fee">
      <Stack gap={1}>
        <Row justify="between" align="baseline" gap={1} sx={tabularNums}>
          <Typography variant="bodyStrong">{year.fee ? `${fmtCredit(year.back)} back of ${fmtCredit(year.fee)}` : 'No fee'}</Typography>
          <Typography variant="label" sx={quiet}>
            {year.fee || year.back ? sinceText(year) : ''}
          </Typography>
        </Row>
        <FeeBar year={year} />
      </Stack>
    </PanelSection>
  )
}

export function sinceText({ since }: FeeYear): string {
  return since ? `since ${dayWithYear(since)}` : 'in the last 12 months'
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Row justify="between" gap={2} sx={{ minHeight: 36, typography: 'body' }}>
      <Box component="span" sx={{ flex: 'none', ...quiet }}>
        {label}
      </Box>
      <Box component="span" sx={{ textAlign: 'end', overflowWrap: 'anywhere' }}>
        {children}
      </Box>
    </Row>
  )
}

export interface AccountProps extends CardEdits {
  account: Account
  card: LinkedCard | undefined
  onRename: (name: string) => void
}

export function AccountSettings({ account, card, onRename, ...edits }: AccountProps) {
  const { me, members } = useHousehold()
  const [name, setName] = useState(account.name)
  const owner = members.find((m) => m.id === account.ownerId)
  const commit = () => (name.trim() ? onRename(name.trim()) : setName(account.name))
  const fields = (
    <PanelSection title="Account">
      <Field label="Belongs to">{owner ? (owner.id === me.id ? 'You' : memberLabel(owner)) : 'Joint account'}</Field>
      <Field label="Bank">{whereHeld(account)}</Field>
      <TextField
        id="proto-account-name"
        label="Name"
        size="small"
        fullWidth
        autoComplete="off"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={commit}
        sx={{ mt: 1, ...inputText }}
      />
    </PanelSection>
  )
  if (!card) {
    return (
      <>
        <CardSection account={account} card={card} {...edits} />
        {fields}
      </>
    )
  }
  return (
    <Expander title="Card and account settings">
      <CardSection account={account} card={card} {...edits} />
      {fields}
    </Expander>
  )
}

