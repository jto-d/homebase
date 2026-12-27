'use client'

import Box from '@mui/material/Box'
import { memberColors, memberInitial, memberLabel } from '@/lib/members'
import { radius } from '@/lib/tokens'

export interface Member {
  id: string
  name?: string | null
  email: string
  color: string
}

export function MemberAvatar({ member, size = 32 }: { member: Member; size?: number }) {
  const { fill, text } = memberColors(member.color)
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
        bgcolor: fill,
        color: text,
        fontSize: Math.round(size * 0.42),
        fontWeight: 600,
        lineHeight: 1,
      }}
    >
      {memberInitial(member)}
    </Box>
  )
}
