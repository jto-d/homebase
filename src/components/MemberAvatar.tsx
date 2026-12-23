'use client'

import Box from '@mui/material/Box'
import { memberColorHex, memberInitial, memberLabel } from '@/lib/members'
import { radius } from '@/lib/tokens'

export interface Member {
  id: string
  name?: string | null
  email: string
  color: string
}

export function MemberAvatar({ member, size = 32 }: { member: Member; size?: number }) {
  return (
    <Box
      component="span"
      title={memberLabel(member)}
      sx={{
        width: size,
        height: size,
        flex: 'none',
        borderRadius: radius.pill,
        display: 'grid',
        placeItems: 'center',
        bgcolor: memberColorHex(member.color),
        color: 'primary.contrastText',
        fontSize: Math.round(size * 0.42),
        fontWeight: 600,
      }}
    >
      {memberInitial(member)}
    </Box>
  )
}
