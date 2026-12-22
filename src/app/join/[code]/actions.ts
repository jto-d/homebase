'use server'

import { cookies } from 'next/headers'
import { z } from 'zod'
import { INVITE_COOKIE } from '@/auth'
import { acceptInvite } from '@/lib/household'
import { action } from '@/server/action'

/** Join the inviter's household as an existing, signed-in user. */
export const joinHousehold = action(z.object({ code: z.string() }), async ({ userId }, { code }) => {
  await acceptInvite({ code, userId })
})

/**
 * Park the invite code in a cookie before handing off to Google, so the `jwt`
 * callback creates the partner directly into the inviter's household.
 *
 * `sameSite: 'lax'` is what makes it work — the cookie must survive the top-level
 * navigation back from accounts.google.com, which 'strict' would drop. Short-lived
 * because it only needs to outlive one OAuth round trip.
 */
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
