'use client'

import Box from '@mui/material/Box'
import { MemberAvatar } from '@/components/MemberAvatar'
import { memberLabel } from '@/lib/members'
import { COARSE, HOVER, tabularNums, TOUCH_SIZE, type LayoutSx } from '@/lib/sx'
import { motion, radius } from '@/lib/tokens'
import { useHousehold } from './HouseholdContext'
import { focusRing } from './navItems'

export function PersonSwitch({
  value,
  onChange,
  everyone,
  count,
  sx,
}: {
  value: string
  onChange: (id: string) => void
  everyone?: string
  count?: (id: string) => number
  sx?: LayoutSx
}) {
  const { me, members } = useHousehold()
  const options = [
    ...(everyone ? [{ id: everyone, label: 'Everyone', member: null }] : []),
    ...members.map((m) => ({ id: m.id, label: m.id === me.id ? 'You' : memberLabel(m).split(' ')[0], member: m })),
  ]

  return (
    <Box component="fieldset" aria-label="Whose" sx={{ display: 'flex', border: 0, p: 0, m: 0, minWidth: 0, ...sx }}>
      {options.map(({ id, label, member }) => {
        const active = id === value
        return (
          <Box
            key={id}
            component="button"
            type="button"
            aria-pressed={active}
            onClick={() => onChange(id)}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              height: 40,
              [COARSE]: { height: TOUCH_SIZE },
              px: 1.25,
              border: 0,
              borderRadius: radius.control,
              bgcolor: 'transparent',
              cursor: 'pointer',
              typography: 'bodyStrong',
              fontFamily: 'inherit',
              fontWeight: 500,
              color: active ? 'text.primary' : 'text.tertiary',
              transition: `color ${motion.fast}`,
              [HOVER]: { '&:hover': { color: 'text.primary' } },
              '&:active': { color: 'text.primary' },
              ...tabularNums,
              ...focusRing,
            }}
          >
            {member && (
              <Box component="span" sx={{ display: 'flex', opacity: active ? 1 : 0.5, transition: `opacity ${motion.fast}` }}>
                <MemberAvatar member={member} size={20} />
              </Box>
            )}
            {label}
            {count && ` ${count(id)}`}
          </Box>
        )
      })}
    </Box>
  )
}
