import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { AppDialog, Stack } from '@/components/ui'
import { today } from '@/lib/date'
import { fmtPoints } from '@/lib/format'
import { firstName } from '@/lib/members'
import { parsePoints, type PointsProgram, type Redemption } from '@/lib/points'
import { inputText } from '@/lib/sx'
import { space } from '@/lib/tokens'
import { useSubmit } from '@/lib/useSubmit'
import { useHousehold } from '../HouseholdContext'
import type { PointsEdits } from './pointsEdits'

interface DialogState {
  open: boolean
  onClose: () => void
  onExited: () => void
}

function SaveForm({
  saving,
  error,
  onSubmit,
  children,
}: {
  saving: boolean
  error: string | null
  onSubmit: () => void
  children: React.ReactNode
}) {
  return (
    <Box
      component="form"
      noValidate
      onSubmit={(e: React.FormEvent) => {
        e.preventDefault()
        onSubmit()
      }}
      sx={{ px: space.dialogInset, pt: 0.5, pb: 2.5, overflowY: 'auto' }}
    >
      <Stack gap={2}>
        {children}
        {error && (
          <Typography variant="body" role="alert" sx={{ color: 'error.main' }}>
            {error}
          </Typography>
        )}
        <Button type="submit" variant="contained" fullWidth loading={saving}>
          Save
        </Button>
      </Stack>
    </Box>
  )
}

export function BalanceDialog({
  program,
  onSave,
  ...dialog
}: DialogState & { program: PointsProgram; onSave: PointsEdits['onBalance'] }) {
  const [typed, setTyped] = useState('')
  const [checked, setChecked] = useState(false)
  const { saving, error, submit } = useSubmit(dialog.onClose)
  const hasKeyboard = useMediaQuery('(pointer: fine)', { noSsr: true })
  const balance = parsePoints(typed)
  const isWrong = checked && balance === null

  return (
    <AppDialog
      {...dialog}
      onClose={() => !saving && dialog.onClose()}
      title={program.name}
      subtitle="New redemptions from today on come off this."
      width={360}
    >
      <SaveForm
        saving={saving}
        error={error}
        onSubmit={() => {
          setChecked(true)
          if (balance !== null) submit(() => onSave(program, balance))
        }}
      >
        <TextField
          id="points-balance"
          label="Balance now"
          size="small"
          fullWidth
          autoFocus={hasKeyboard}
          autoComplete="off"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          error={isWrong}
          helperText={isWrong ? 'Enter a whole number, like 84,200' : 'From the bank’s or airline’s site'}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { inputMode: 'numeric' } }}
          sx={{ mt: 1, ...inputText }}
        />
      </SaveForm>
    </AppDialog>
  )
}

export function RedemptionDialog({
  programs,
  old,
  onSave,
  onDelete,
  ...dialog
}: DialogState & Pick<PointsEdits, 'onSave' | 'onDelete'> & { programs: PointsProgram[]; old?: Redemption }) {
  const { me, partner, members } = useHousehold()
  const [entry, setEntry] = useState({
    programId: old?.programId ?? (programs.find((p) => p.ownerId === me.id) ?? programs[0]!).id,
    what: old?.what ?? '',
    points: old ? fmtPoints(old.points) : '',
    day: old?.day ?? today(),
  })
  const [checked, setChecked] = useState(false)
  const { saving, error, submit } = useSubmit(dialog.onClose)
  const hasKeyboard = useMediaQuery('(pointer: fine)', { noSsr: true })
  const points = parsePoints(entry.points)
  const wrong = {
    what: entry.what.trim() ? null : 'Say what it was, like a flight',
    points: points ? null : 'Enter a whole number, like 24,000',
    day: entry.day && entry.day <= today() ? null : 'Pick a day up to today',
  }

  const field = (name: keyof typeof entry) => ({
    id: `redemption-${name}`,
    size: 'small' as const,
    fullWidth: true,
    value: entry[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setEntry({ ...entry, [name]: e.target.value }),
  })
  const check = (name: keyof typeof wrong) => ({ error: checked && wrong[name] !== null, helperText: checked && wrong[name] })
  const nameOf = ({ name, ownerId }: PointsProgram) => {
    const owner = members.find((m) => m.id === ownerId)
    return partner && owner ? `${name}, ${ownerId === me.id ? 'you' : firstName(owner)}` : name
  }

  return (
    <AppDialog {...dialog} onClose={() => !saving && dialog.onClose()} title={old ? 'Edit redemption' : 'Log a redemption'}>
      <SaveForm
        saving={saving}
        error={error}
        onSubmit={() => {
          setChecked(true)
          if (!points || Object.values(wrong).some(Boolean)) return
          submit(() => onSave({ ...entry, what: entry.what.trim(), points }, old))
        }}
      >
        <TextField
          {...field('what')}
          {...check('what')}
          label="What for"
          autoFocus={hasKeyboard && !old}
          autoComplete="off"
          sx={{ mt: 1, ...inputText }}
        />
        <TextField {...field('programId')} select label="Paid with" sx={inputText}>
          {programs.map((p) => (
            <MenuItem key={p.id} value={p.id}>
              {nameOf(p)}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          {...field('points')}
          {...check('points')}
          label="How many"
          autoComplete="off"
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          sx={inputText}
        />
        <TextField
          {...field('day')}
          {...check('day')}
          type="date"
          label="Date"
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today() } }}
          sx={inputText}
        />
      </SaveForm>
      {old && (
        <Button
          color="error"
          disabled={saving}
          onClick={() => {
            dialog.onClose()
            onDelete(old)
          }}
          sx={{ mx: space.dialogInset, mt: -1.5, mb: 2 }}
        >
          Delete
        </Button>
      )}
    </AppDialog>
  )
}
