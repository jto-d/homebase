'use client'

import { Row } from '@/components/ui'
import { MemberAvatar } from '@/components/MemberAvatar'
import { useHousehold } from '../HouseholdContext'

export function PayerAvatar({ ownerId, size = 20 }: { ownerId: string | null; size?: number }) {
  const { members } = useHousehold()
  const payer = members.find((m) => m.id === ownerId)
  if (payer) return <MemberAvatar member={payer} size={size} />
  return (
    <Row inline title="Joint account" sx={{ '& > :not(:first-of-type)': { ml: -0.75 } }}>
      {members.map((m) => (
        <MemberAvatar key={m.id} member={m} size={size * 0.8} />
      ))}
    </Row>
  )
}
