'use client'

import { useState, useTransition } from 'react'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { ColorSwitch } from '@/components/Backdrop'
import { MemberAvatar } from '@/components/MemberAvatar'
import { MonthStepper } from '@/components/MonthStepper'
import { SurfaceCard } from '@/components/ui'
import { attempt } from '@/lib/attempt'
import { currentMonth, type MonthSel } from '@/lib/date'
import { memberLabel } from '@/lib/members'
import { clearError, showDone, showError } from '@/lib/notify'
import { useHousehold } from '../HouseholdContext'
import { PageColumn } from '../PageColumn'
import { PageHeader } from '../PageHeader'
import { createInviteLink, setBudgetStart } from './actions'

export function SettingsView() {
  const { me, partner, budgetStart } = useHousehold()
  const [inviting, startInvite] = useTransition()
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const [sel, setSel] = useState<MonthSel>(budgetStart ?? currentMonth())
  const [savingStart, startSaving] = useTransition()
  const startDirty = budgetStart == null || sel.year !== budgetStart.year || sel.month !== budgetStart.month

  function handleSaveStart() {
    startSaving(async () => {
      const { error } = await attempt(setBudgetStart(sel))
      if (error) showError(error)
      else {
        clearError()
        showDone('Saved.')
      }
    })
  }

  function handleCreateInvite() {
    startInvite(async () => {
      const { data, error } = await attempt(createInviteLink({}))
      if (error) showError(error)
      if (!data) return
      clearError()
      setInviteUrl(data.url)
      setCopied(false)
    })
  }

  async function handleCopy() {
    if (!inviteUrl) return
    try {
      await navigator.clipboard.writeText(inviteUrl)
    } catch {
      return showError('Couldn’t copy the link. Select it and copy it yourself.')
    }
    clearError()
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <>
      <PageHeader heading={<Typography variant="pageTitle">Settings</Typography>} />
      <PageColumn gap={2}>
        <SurfaceCard>
          <Stack spacing={2} sx={{ p: 2.5 }}>
            <Typography variant="panelTitle">
              Household
            </Typography>

            <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
              <MemberAvatar member={me} />
              <Typography variant="bodyStrong">{memberLabel(me)} (you)</Typography>
            </Stack>

            {partner ? (
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <MemberAvatar member={partner} />
                <Stack>
                  <Typography variant="bodyStrong">{memberLabel(partner)}</Typography>
                  <Typography variant="label" sx={{ color: 'text.secondary' }}>
                    {partner.email}
                  </Typography>
                </Stack>
              </Stack>
            ) : (
              <>
                <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
                  Send your partner a link to join. It works once and never expires.
                </Typography>

                {inviteUrl ? (
                  <Stack spacing={1}>
                    <TextField
                      value={inviteUrl}
                      size="small"
                      fullWidth
                      slotProps={{ htmlInput: { readOnly: true, 'aria-label': 'Invite link' } }}
                    />
                    <Stack direction="row" spacing={1}>
                      <Button variant="contained" onClick={handleCopy} sx={{ minWidth: 104 }}>
                        {copied ? 'Copied' : 'Copy link'}
                      </Button>
                      <Button onClick={handleCreateInvite} loading={inviting}>
                        New link
                      </Button>
                    </Stack>
                  </Stack>
                ) : (
                  <Button
                    variant="contained"
                    onClick={handleCreateInvite}
                    loading={inviting}
                    sx={{ alignSelf: 'flex-start' }}
                  >
                    Create invite link
                  </Button>
                )}
              </>
            )}
          </Stack>
        </SurfaceCard>

        <SurfaceCard>
          <Stack spacing={2} sx={{ p: 2.5 }}>
            <Typography variant="panelTitle">
              Budget
            </Typography>

            <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
              The first month of your budget. Earlier months are hidden{partner ? ' for both of you' : ''}.
            </Typography>

            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'stretch' }}>
              <MonthStepper value={sel} onChange={setSel} />
              <Button variant="contained" onClick={handleSaveStart} disabled={!startDirty} loading={savingStart}>
                Save
              </Button>
            </Stack>
          </Stack>
        </SurfaceCard>

        <SurfaceCard>
          <Stack spacing={2} sx={{ p: 2.5, alignItems: 'flex-start' }}>
            <Typography variant="panelTitle">
              Color
            </Typography>
            <Typography variant="paragraph" sx={{ color: 'text.secondary' }}>
              The gradient around the page, and the graphs, avatars and buttons that match it. On this device only.
            </Typography>
            <ColorSwitch />
          </Stack>
        </SurfaceCard>
      </PageColumn>
    </>
  )
}
