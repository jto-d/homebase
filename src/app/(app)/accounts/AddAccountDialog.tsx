'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import type { Member } from '@/components/MemberAvatar'
import { AppDialog, CatGlyph, Eyebrow, Row, Stack } from '@/components/ui'
import { ACCOUNT_TYPES, accountKind, MAX_BALANCE, signedBalance, type AccountType } from '@/lib/accountTypes'
import { parseMoney } from '@/lib/budget'
import { fmtNet } from '@/lib/format'
import { memberLabel } from '@/lib/members'
import { HOVER, inputText, tabularNums } from '@/lib/sx'
import { icon, motion, radius, space } from '@/lib/tokens'
import { useSubmit } from '@/lib/useSubmit'
import { focusRing } from '../navItems'

const JOINT = '__joint__'

interface NewAccount {
  name: string
  type: AccountType
  amount: number
  ownerId: string | null
}

interface AddAccountDialogProps {
  open: boolean
  onClose: () => void
  onExited: () => void
  onConnect: () => void
  onAdd: (account: NewAccount) => Promise<string | null>
  members: Member[]
  meId: string
  netWorth: number
}

export function AddAccountDialog({ open, onClose, onExited, onConnect, ...form }: AddAccountDialogProps) {
  const [type, setType] = useState<AccountType | null>(null)
  const { saving, error, setError, submit } = useSubmit(onClose)
  const title =
    type == null ? 'What are you adding?' : accountKind(type) === 'credit' ? 'How much is owed?' : 'How much is in it?'

  return (
    <AppDialog open={open} onClose={() => !saving && onClose()} onExited={onExited} title={title} width={420}>
      <Box key={type == null ? 'choose' : 'amount'} sx={{ px: space.dialogInset, pt: 0.5, pb: space.dialogInset, overflowY: 'auto' }}>
        {type == null ? (
          <Stack gap={2.5}>
            <Choice onClick={onConnect}>
              <CatGlyph icon="landmark" tone="accent" />
              <Box sx={{ flex: 1 }}>
                <Typography variant="bodyStrong">Connect a bank</Typography>
                <Typography variant="label" sx={{ color: 'text.secondary' }}>
                  Balances update by themselves
                </Typography>
              </Box>
              <ChevronRightIcon sx={{ fontSize: icon.lg, color: 'text.secondary' }} />
            </Choice>
            <Box>
              <Eyebrow sx={{ mb: 1 }}>Or enter it by hand</Eyebrow>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                {ACCOUNT_TYPES.map(({ name, icon: glyph }) => (
                  <Choice key={name} onClick={() => setType(name)}>
                    <CatGlyph icon={glyph} size={28} />
                    <Typography variant="bodyStrong">{name}</Typography>
                  </Choice>
                ))}
              </Box>
            </Box>
          </Stack>
        ) : (
          <BalanceForm
            type={type}
            saving={saving}
            error={error}
            submit={submit}
            onBack={() => {
              setType(null)
              setError(null)
            }}
            {...form}
          />
        )}
      </Box>
    </AppDialog>
  )
}

function Choice({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        p: 1.25,
        width: '100%',
        minHeight: 52,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: radius.field,
        bgcolor: 'background.paper',
        color: 'text.primary',
        fontFamily: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
        transition: `background-color ${motion.fast}`,
        [HOVER]: { '&:hover': { bgcolor: 'hover.row' } },
        '&:active': { bgcolor: 'hover.control' },
        ...focusRing,
      }}
    >
      {children}
    </Box>
  )
}

function BalanceForm({
  type,
  members,
  meId,
  netWorth,
  saving,
  error,
  submit,
  onBack,
  onAdd,
}: Pick<AddAccountDialogProps, 'members' | 'meId' | 'netWorth' | 'onAdd'> &
  Pick<ReturnType<typeof useSubmit>, 'saving' | 'error' | 'submit'> & { type: AccountType; onBack: () => void }) {
  const [typed, setTyped] = useState('')
  const [name, setName] = useState<string>(type)
  const [owner, setOwner] = useState(meId)
  const [checked, setChecked] = useState(false)
  const hasKeyboard = useMediaQuery('(pointer: fine)', { noSsr: true })

  const amount = parseMoney(typed)
  const amountError =
    amount == null ? 'Enter an amount, like 26,180' : amount > MAX_BALANCE ? 'That amount is too large' : null
  const showAmountError = checked && amountError != null
  const nameMissing = checked && !name.trim()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setChecked(true)
    if (amount == null || amountError || !name.trim()) return
    submit(() => onAdd({ name, type, amount, ownerId: owner === JOINT ? null : owner }))
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <Stack gap={2}>
        <Box>
          <Box
            component="label"
            sx={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 0.5,
              pb: 1,
              typography: 'statXl',
              cursor: 'text',
              borderBottom: '1px solid',
              borderColor: showAmountError ? 'error.main' : 'divider',
              '&:focus-within': { borderColor: showAmountError ? 'error.main' : 'primary.main' },
            }}
          >
            <Box component="span" sx={{ color: 'text.tertiary' }}>$</Box>
            <Box
              component="input"
              autoFocus={hasKeyboard}
              aria-label={accountKind(type) === 'credit' ? 'Amount owed' : 'Balance'}
              aria-invalid={showAmountError}
              aria-describedby="balance-help"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              value={typed}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTyped(e.target.value.replace('$', ''))}
              sx={{
                width: '100%',
                p: 0,
                border: 0,
                outline: 0,
                bgcolor: 'transparent',
                color: 'text.primary',
                typography: 'statXl',
                fontFamily: 'inherit',
                '&::placeholder': { color: 'text.disabled', opacity: 1 },
              }}
            />
          </Box>
          <Typography
            id="balance-help"
            variant="label"
            aria-live="polite"
            sx={{ mt: 1, color: showAmountError ? 'error.main' : 'text.secondary', ...tabularNums }}
          >
            {showAmountError
              ? amountError
              : amount
                ? `Net worth goes from ${fmtNet(netWorth)} to ${fmtNet(netWorth + signedBalance(type, amount))}`
                : `Net worth is ${fmtNet(netWorth)} now`}
          </Typography>
        </Box>
        <TextField
          id="account-name"
          label="Name"
          size="small"
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={nameMissing}
          helperText={nameMissing && 'Give it a name'}
          sx={inputText}
        />
        <TextField id="account-owner" label="Belongs to" size="small" select value={owner} onChange={(e) => setOwner(e.target.value)} sx={inputText}>
          {members.map((m) => (
            <MenuItem key={m.id} value={m.id}>
              {memberLabel(m)}
            </MenuItem>
          ))}
          <MenuItem value={JOINT}>Joint account</MenuItem>
        </TextField>
        {error && (
          <Typography variant="body" role="alert" sx={{ color: 'error.main' }}>
            {error}
          </Typography>
        )}
        <Row justify="end" gap={1}>
          <Button variant="subtle" size="small" onClick={onBack} disabled={saving}>
            Back
          </Button>
          <Button type="submit" variant="contained" size="small" loading={saving}>
            Add account
          </Button>
        </Row>
      </Stack>
    </form>
  )
}
