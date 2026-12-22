import type { ActionResult } from '@/server/action'

/**
 * Await a server action from the client. Actions return their own failures, but
 * the call itself still rejects when the request never lands (offline, or a
 * deploy replaced the action); this turns that into the same `{ error }`.
 */
export function attempt<T>(sent: Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  return sent.catch(() => ({ error: "Couldn't reach the server. Try again." }))
}
