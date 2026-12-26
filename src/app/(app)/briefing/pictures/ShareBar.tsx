import Box from '@mui/material/Box'
import { MemberAvatar } from '@/components/MemberAvatar'
import { Row, Stack } from '@/components/ui'
import { fmtMoney } from '@/lib/format'
import { firstName } from '@/lib/members'
import { radius } from '@/lib/tokens'
import { useHousehold } from '../../HouseholdContext'
import { paidBy, type Charge } from '../digest'
import { Caption, Picture } from './Picture'

export function ShareBar({ charges, tall = false }: { charges: readonly Charge[]; tall?: boolean }) {
  const { me, partner } = useHousehold()
  if (!partner) return null
  const sides = [me, partner].map((member) => ({
    member,
    amount: paidBy(charges, member.id, me.id),
    color: member.color === 'amber' ? 'text.disabled' : 'chart.spent',
  }))
  return (
    <Picture label={sides.map(({ member, amount }) => `${member.id === me.id ? 'Your' : `${firstName(member)}’s`} share is ${fmtMoney(amount)}.`).join(' ')}>
      <Stack gap={0.75}>
        <Row gap={0.25} sx={{ height: tall ? 28 : 12, borderRadius: radius.inner, overflow: 'hidden' }}>
          {sides
            .filter((s) => s.amount > 0)
            .map(({ member, amount, color }) => (
              <Box key={member.id} sx={{ flex: `${amount} 0 0`, height: '100%', bgcolor: color }} />
            ))}
        </Row>
        <Row justify="between">
          {sides.map(({ member, amount }, i) => (
            <Row key={member.id} gap={0.5} sx={{ flexDirection: i === 0 ? 'row' : 'row-reverse' }}>
              <MemberAvatar member={member} size={16} />
              <Caption strong={amount > 0}>{amount > 0 ? fmtMoney(amount) : 'Nothing'}</Caption>
            </Row>
          ))}
        </Row>
      </Stack>
    </Picture>
  )
}
