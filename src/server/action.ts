import { refresh } from 'next/cache'
import { z } from 'zod'
import { publicMessage } from '@/lib/errors'
import { requireHousehold, type Viewer } from './session'

export type ActionResult<T> = { data: T; error?: undefined } | { data?: undefined; error: string }

export const monthFields = { year: z.int(), month: z.int().min(1).max(12) }

export function action<S extends z.ZodType, T>(
  schema: S,
  run: (viewer: Viewer, input: z.output<S>) => Promise<T>,
  { refreshPage = true }: { refreshPage?: boolean } = {}
) {
  return async (raw: z.input<S>): Promise<ActionResult<T>> => {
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
