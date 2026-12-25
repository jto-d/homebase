import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Collapse from '@mui/material/Collapse'
import MuiLink from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import Link from 'next/link'
import { useHousehold } from '@/app/(app)/HouseholdContext'
import { UpdateShell } from '@/app/(app)/briefing/updates/UpdateShell'
import { Chevron, ExitList, ListRow, Row, Stack, SurfaceCard } from '@/components/ui'
import { sumMoney } from '@/lib/budget'
import { fmtDay, fmtDollars, weekdayName } from '@/lib/format'
import { firstName } from '@/lib/members'
import { showDone } from '@/lib/notify'
import { tabularNums } from '@/lib/sx'
import { useSearch } from '../shims/navigation'
import { get, set, useStore, type Perk } from './store'

const COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five']

function when({ day, days }: Perk): string {
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  return days < 7 ? weekdayName(day) : `on ${fmtDay(day)}`
}

const credit = (p: Perk) => `${fmtDollars(p.amount)} ${p.name} credit`
function expire(perks: readonly Perk[]): string {
  const last = perks.reduce((a, b) => (b.days > a.days ? b : a))
  return `expire ${perks.every((p) => p.days === last.days) ? '' : 'by '}${when(last)}`
}

function use(perk: Perk) {
  const before = get().perks
  document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
  set({ perks: before.filter((p) => p.id !== perk.id) })
  showDone(`Marked the ${credit(perk)} as used.`, () => set({ perks: before }))
}

function UsedButton({ perk }: { perk: Perk }) {
  return (
    <Button
      variant="outlined"
      size="small"
      aria-label={`I used the ${credit(perk)}`}
      onClick={(e) => e.detail < 2 && use(perk)}
      sx={{ flex: 'none' }}
    >
      I used it
    </Button>
  )
}

function useWhose(perk: Perk | undefined) {
  const { me, members } = useHousehold()
  const owner = members.find((m) => m.id === perk?.ownerId) ?? me
  return owner.id === me.id ? 'Your' : `${firstName(owner)}’s`
}

function PerkRows({ perks }: { perks: Perk[] }) {
  return (
    <SurfaceCard>
      <ExitList grow>
        {perks.map((perk, i) => (
          <ListRow key={perk.id} last={i === perks.length - 1} gap={2} justify="between">
            <Stack gap={0.25} sx={{ minWidth: 0, textWrap: 'pretty', ...tabularNums }}>
              <Typography variant="bodyStrong">{credit(perk)}</Typography>
              <Typography variant="label" sx={{ color: 'text.secondary' }}>
                Expires {when(perk)}. {perk.how}
              </Typography>
            </Stack>
            <UsedButton perk={perk} />
          </ListRow>
        ))}
      </ExitList>
    </SurfaceCard>
  )
}

export function PerkUpdate({ update: { perks } }: { update: { perks: Perk[] } }) {
  const whose = useWhose(perks[0])
  if (perks.length === 1) {
    const [perk] = perks as [Perk]
    return (
      <UpdateShell why={perk.how} action={<UsedButton perk={perk} />}>
        <strong>
          {whose} {credit(perk)} expires {when(perk)}.
        </strong>
      </UpdateShell>
    )
  }
  const list = perks.map((p) => `${fmtDollars(p.amount)} ${p.name}`)
  return (
    <UpdateShell why={`${list.slice(0, -1).join(', ')} and ${list.at(-1)}.`}>
      <strong>
        {COUNT[perks.length]} card credits {expire(perks)}.
      </strong>{' '}
      <MuiLink component={Link} href="/accounts">
        See your cards
      </MuiLink>
    </UpdateShell>
  )
}

function HeadlinePerks({ perks }: { perks: Perk[] }) {
  const [open, setOpen] = useState(false)
  const whose = useWhose(perks[0])
  const line =
    perks.length === 1
      ? `${whose} ${credit(perks[0]!)} expires ${when(perks[0]!)}.`
      : `${COUNT[perks.length]} card credits worth ${fmtDollars(sumMoney(perks, (p) => p.amount))} ${expire(perks)}.`
  return (
    <Box>
      <Button
        variant="subtle"
        size="small"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        endIcon={<Chevron open={open} />}
        sx={{ ml: -1.25, color: 'text.primary', textAlign: 'start', letterSpacing: 0, ...tabularNums }}
      >
        {line}
      </Button>
      <Collapse in={open} mountOnEnter>
        {perks.length === 1 ? (
          <Row gap={2} justify="between" sx={{ pt: 0.5 }}>
            <Typography variant="body" sx={{ color: 'text.secondary', textWrap: 'pretty' }}>
              {perks[0]!.how}
            </Typography>
            <UsedButton perk={perks[0]!} />
          </Row>
        ) : (
          <Box sx={{ pt: 1 }}>
            <PerkRows perks={perks} />
          </Box>
        )}
      </Collapse>
    </Box>
  )
}

function usePerks() {
  const { variant, perks } = useStore()
  const asked = new URLSearchParams(useSearch()).get('ownerId')
  const { me } = useHousehold()
  return { variant, perks: perks.filter((p) => p.ownerId === (asked ?? me.id)) }
}

export function UnderHeadline() {
  const { variant, perks } = usePerks()
  return (
    <ExitList grow>{variant === 1 && perks.length > 0 ? <HeadlinePerks key={perks[0]!.ownerId} perks={perks} /> : null}</ExitList>
  )
}

export function SignOff() {
  const { variant, perks } = usePerks()
  return (
    <Box sx={{ maxWidth: 720 }}>
      <ExitList grow>
        {variant === 2 && perks.length > 0 ? (
          <Stack key={perks[0]!.ownerId} component="section" gap={2} aria-labelledby="before-you-go" sx={{ pt: 5 }}>
            <Typography id="before-you-go" variant="title" component="h2">
              Before you go
            </Typography>
            <PerkRows perks={perks} />
          </Stack>
        ) : null}
      </ExitList>
    </Box>
  )
}
