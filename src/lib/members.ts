import { palette } from './tokens'

export const MEMBER_COLORS = ['teal', 'amber'] as const

export type MemberColor = (typeof MEMBER_COLORS)[number]

export function nextMemberColor(taken: readonly string[]): MemberColor {
  return MEMBER_COLORS.find((color) => !taken.includes(color)) ?? MEMBER_COLORS[0]
}

export function memberColors(color: string): { fill: string; text: string } {
  const known = MEMBER_COLORS.find((c) => c === color) ?? 'teal'
  return { fill: palette.member[known], text: palette.memberText[known] }
}

export function memberLabel(user: { name?: string | null; email: string }): string {
  return user.name?.trim() || user.email.split('@')[0]
}

export function firstName(user: { name?: string | null; email: string }): string {
  return memberLabel(user).split(' ')[0]
}

export function memberInitial(user: { name?: string | null; email: string }): string {
  return (memberLabel(user)[0] ?? '?').toUpperCase()
}
