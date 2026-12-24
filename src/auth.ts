import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'
import { cookies } from 'next/headers'
import { upsertUserForSignIn } from '@/lib/household'

export const INVITE_COOKIE = 'homebase.invite'

declare module 'next-auth' {
  interface Session {
    userId?: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    userId?: string
  }
}

async function takeInviteCookie(): Promise<string | null> {
  try {
    const store = await cookies()
    const code = store.get(INVITE_COOKIE)?.value ?? null
    if (code) store.delete(INVITE_COOKIE)
    return code
  } catch {
    return null
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers: [Google],
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile?.email) {
        const user = await upsertUserForSignIn({
          email: profile.email,
          name: profile.name,
          inviteCode: await takeInviteCookie(),
        })
        token.userId = user.id
      }
      return token
    },
    async session({ session, token }) {
      if (token.userId) session.userId = token.userId
      return session
    },
  },
})
