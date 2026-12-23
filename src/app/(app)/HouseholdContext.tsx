'use client'

import { createContext, useContext } from 'react'
import type { Member } from '@/components/MemberAvatar'
import type { MonthSel } from '@/components/MonthStepper'

export interface HouseholdContextValue {
  me: Member
  partner: Member | null
  members: Member[]
  budgetStart: MonthSel | null
}

const HouseholdContext = createContext<HouseholdContextValue | null>(null)

export const HouseholdProvider = HouseholdContext.Provider

export function useHousehold(): HouseholdContextValue {
  const ctx = useContext(HouseholdContext)
  if (!ctx) throw new Error('useHousehold must be used within the app layout')
  return ctx
}
