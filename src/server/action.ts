/**
 * Wraps a write from src/server/ as a server action: gate, validate, run, refresh.
 *
 *   'use server'
 *   export const deleteTransaction = action(z.object({ id: z.string() }), ({ householdId }, input) =>
 *     transactions.deleteTransaction(householdId, input)
 *   )
 *
 * Actions are public POST endpoints and TypeScript is gone at runtime, so the
 * schema is what stops an object from arriving where Prisma expects an id.
 */
import { refresh } from 'next/cache'
import { z } from 'zod'
import { publicMessage } from '@/lib/errors'
import { requireHousehold, type Viewer } from './session'

/** Failures come back as data: Next replaces a thrown error's message in production. */
export type ActionResult<T> = { data: T; error?: undefined } | { data?: undefined; error: string }

/** Spread into a schema that takes a month. */
export const monthFields = { year: z.int(), month: z.int().min(1).max(12) }

export function action<S extends z.ZodType, T>(
  schema: S,
  run: (viewer: Viewer, input: z.output<S>) => Promise<T>,
  /** Turn off for an action that changes nothing on screen, to save re-running the page's reads. */
  { refreshPage = true }: { refreshPage?: boolean } = {}
) {
  return async (raw: z.input<S>): Promise<ActionResult<T>> => {
    // Outside the try: a signed-out caller is redirected, and redirect() throws.
    const viewer = await requireHousehold()

    const input = schema.safeParse(raw)
    if (!input.success) return { error: 'That input is not valid' }

    try {
      const data = await run(viewer, input.data)
      if (refreshPage) refresh()
      return { data }
    } catch (error) {
      return { error: publicMessage(error) }
    }
  }
}
