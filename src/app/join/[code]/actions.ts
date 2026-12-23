'use server'

import { cookies } from 'next/headers'
import { z } from 'zod'
import { INVITE_COOKIE } from '@/auth'
import { acceptInvite } from '@/lib/household'
import { action } from '@/server/action'

export const joinHousehold = action(z.object({ code: z.string() }), async ({ userId }, { code }) => {
  await acceptInvite({ code, userId })
})

export async function stashInviteCode(code: string): Promise<void> {
  const store = await cookies()
  store.set(INVITE_COOKIE, code, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 10,
  })
}
