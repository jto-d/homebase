'use client'

import { useEffect, useEffectEvent, useOptimistic, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { currentMonth, type MonthSel } from '@/lib/date'

export function useUrlState<T extends MonthSel>(loaded: T) {
  const router = useRouter()
  const asked = useSearchParams().has('month')
  const [loading, startTransition] = useTransition()
  const [shown, show] = useOptimistic(loaded)

  function go(patch: Partial<T>, how: 'push' | 'replace' = 'push') {
    const next = { ...shown, ...patch }
    const query = new URLSearchParams(
      Object.entries(next).flatMap(([key, value]) => (value === '' ? [] : [[key, String(value)]]))
    )
    startTransition(() => {
      show(next)
      router[how](`?${query}`, { scroll: false })
    })
  }

  const goToCurrentMonth = useEffectEvent(() => {
    const now = currentMonth()
    if (now.year !== loaded.year || now.month !== loaded.month) go(now as Partial<T>, 'replace')
  })
  useEffect(() => {
    if (!asked) goToCurrentMonth()
  }, [asked])

  return { shown, go, loading }
}
