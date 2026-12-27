'use client'

import Box from '@mui/material/Box'
import { MemberAvatar } from '@/components/MemberAvatar'
import { firstName } from '@/lib/members'
import { COARSE, HOVER, tabularNums, type LayoutSx } from '@/lib/sx'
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
    ...members.map((m) => ({ id: m.id, label: m.id === me.id ? 'You' : firstName(m), member: m })),
  ]

  return (
    <Box component="fieldset" aria-label="Person" sx={{ display: 'flex', gap: 0.5, border: 0, p: 0, m: 0, minWidth: 0, ...sx }}>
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
              position: 'relative',
              height: 26,
              [COARSE]: { height: 32, '&::after': { content: '""', position: 'absolute', inset: '-7px 0' } },
              px: 1.25,
              border: '1px solid',
              borderColor: active ? 'outline' : 'divider',
              borderRadius: radius.pill,
              bgcolor: active ? 'background.paper' : 'transparent',
              cursor: 'pointer',
              typography: 'label',
              lineHeight: 1,
              fontFamily: 'inherit',
              color: active ? 'text.primary' : 'text.secondary',
              transition: ['background-color', 'border-color', 'color'].map((p) => `${p} ${motion.fast}`).join(', '),
              [HOVER]: { '&:hover': { color: 'text.primary' } },
              '&:active': { color: 'text.primary' },
              ...tabularNums,
              ...focusRing,
            }}
          >
            {member && (
              <Box component="span" sx={{ display: 'flex', ml: -0.5 }}>
                <MemberAvatar member={member} size={16} />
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
