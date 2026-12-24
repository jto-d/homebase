import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { attempt } from '@/lib/attempt'
import type { ActionResult } from '@/server/action'
import type { Bank } from '@/server/plaid'

export function useBankSync(banks: Bank[]): boolean {
  const router = useRouter()
  const pathname = usePathname()
  const [syncing, setSyncing] = useState(false)
  const running = useRef(false)
  const due = Math.min(...banks.map((b) => (b.nextSyncAt ? Date.parse(b.nextSyncAt) : 0)))

  useEffect(() => {
    if (!Number.isFinite(due)) return

    async function syncIfDue() {
      if (running.current || document.hidden || Date.now() < due) return
      running.current = true
      setSyncing(true)
      const { error } = await attempt(
        fetch('/api/plaid/sync', { method: 'POST' }).then((res): Promise<ActionResult<null>> => res.json())
      )
      running.current = false
      setSyncing(false)
      if (!error) router.refresh()
    }

    const timer = setTimeout(syncIfDue, Math.max(0, due - Date.now()))
    document.addEventListener('visibilitychange', syncIfDue)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', syncIfDue)
    }
  }, [due, pathname, router])

  return syncing
}
