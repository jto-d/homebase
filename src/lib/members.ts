import { palette } from './tokens'

export const MEMBER_COLORS = ['teal', 'amber'] as const

export type MemberColor = (typeof MEMBER_COLORS)[number]

export const MEMBER_COLOR_HEX: Record<MemberColor, string> = palette.member

export function nextMemberColor(taken: readonly string[]): MemberColor {
  return MEMBER_COLORS.find((color) => !taken.includes(color)) ?? MEMBER_COLORS[0]
}

export function memberColorHex(color: string): string {
  return MEMBER_COLOR_HEX[color as MemberColor] ?? MEMBER_COLOR_HEX.teal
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
