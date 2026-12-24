import type { Member } from '@/components/MemberAvatar'
import { fmtMoney } from '@/lib/format'
import { firstName } from '@/lib/members'
import { EVERYONE, shareOf, type Subscription } from '@/lib/subscriptions'
import { useHousehold } from '../HouseholdContext'

export function useSplitWords() {
  const { me, partner, members } = useHousehold()
  const otherThan = (payerId: string): Member => members.find((m) => m.id !== payerId) ?? me

  function splitWords(s: Subscription, view: string): string {
    if (!partner) return ''
    if (view !== EVERYONE) return s.price == null || shareOf(s, view) === s.price ? '' : `of ${fmtMoney(s.price)}`
    if (s.partnerPercent === 0) return 'Not split'
    if (s.partnerPercent === 50) return '50/50'
    const other = otherThan(s.payerId)
    return other.id === me.id ? `You pay ${s.partnerPercent}%` : `${firstName(other)} pays ${s.partnerPercent}%`
  }
  return { splitWords, otherThan }
}
