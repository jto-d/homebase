'use client'

import { useEffect, useEffectEvent, useOptimistic, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { currentMonth, type MonthSel } from '@/components/MonthStepper'

/**
 * The page's selection (month, and whose budget) kept in the URL, so the server
 * can load it and refresh and back keep your place.
 *
 * `loaded` is what the data on screen is for. `shown` runs ahead of it while the
 * next selection loads, so stepping three months in a row counts all three.
 */
export function useUrlState<T extends MonthSel>(loaded: T) {
  const router = useRouter()
  const asked = useSearchParams().has('month')
  const [loading, startTransition] = useTransition()
  const [shown, show] = useOptimistic(loaded)

  function go(patch: Partial<T>, how: 'push' | 'replace' = 'push') {
    const next = { ...shown, ...patch }
    const query = new URLSearchParams(Object.entries(next).map(([key, value]) => [key, String(value)]))
    startTransition(() => {
      show(next)
      router[how](`?${query}`, { scroll: false })
    })
  }

  // With no month in the URL the server used its own clock. Ours wins if they differ.
  const goToCurrentMonth = useEffectEvent(() => {
    const now = currentMonth()
    if (now.year !== loaded.year || now.month !== loaded.month) go(now as Partial<T>, 'replace')
  })
  // Only when the URL loses its month, not on every render.
  useEffect(() => {
    if (!asked) goToCurrentMonth()
  }, [asked])

  return { shown, go, loading }
}
