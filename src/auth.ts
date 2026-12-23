import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { upsertUserForSignIn } from '@/lib/household'

export const INVITE_COOKIE = 'homebase.invite'

declare module 'next-auth' {
  interface Session {
    userId?: string
    householdId?: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    userId?: string
    householdId?: string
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
    async jwt({ token, account, profile, trigger }) {
      if (account && profile?.email) {
        const user = await upsertUserForSignIn({
          email: profile.email,
          name: profile.name,
          inviteCode: await takeInviteCookie(),
        })
        token.userId = user.id
        token.householdId = user.householdId
      } else if (trigger === 'update' && token.userId) {
        const user = await prisma.user.findUnique({
          where: { id: token.userId },
          select: { householdId: true },
        })
        if (user) token.householdId = user.householdId
      }
      return token
    },
    async session({ session, token }) {
      if (token.userId) session.userId = token.userId
      if (token.householdId) session.householdId = token.householdId
      return session
    },
  },
})
