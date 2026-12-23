import type { ActionResult } from '@/server/action'

export function attempt<T>(sent: Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  return sent.catch(() => ({ error: "Couldn't reach the server. Try again." }))
}
